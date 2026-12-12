//! Run Length Encoded (RLE) patterns, the standard format used by LifeWiki and Golly.
//!
//! ```text
//! #N Glider
//! x = 3, y = 3, rule = B3/S23
//! bob$2bo$3o!
//! ```

use crate::rule::Rule;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Pattern {
    pub name: Option<String>,
    /// `#C` / `#c` comment lines, in order.
    pub comments: Vec<String>,
    pub width: u32,
    pub height: u32,
    pub rule: Option<Rule>,
    /// Live cells relative to the pattern's top-left corner.
    pub cells: Vec<(u32, u32)>,
}

pub fn parse(input: &str) -> Result<Pattern, String> {
    let mut name = None;
    let mut comments = Vec::new();
    let mut header: Option<(u32, u32, Option<Rule>)> = None;
    let mut body = String::new();

    for line in input.lines() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }
        if let Some(rest) = line.strip_prefix('#') {
            let mut chars = rest.chars();
            let kind = chars.next().unwrap_or(' ');
            let text = chars.as_str().trim().to_string();
            match kind {
                'N' => name = Some(text),
                'C' | 'c' => comments.push(text),
                _ => {} // #O author, #P/#R offsets etc. are ignored
            }
            continue;
        }
        if header.is_none() && line.starts_with('x') {
            header = Some(parse_header(line)?);
            continue;
        }
        body.push_str(line);
        if line.contains('!') {
            break;
        }
    }

    let cells = parse_body(&body)?;

    let (width, height, rule) = match header {
        Some(h) => h,
        None => {
            // No header: size the pattern from its cells.
            let w = cells.iter().map(|c| c.0 + 1).max().unwrap_or(0);
            let h = cells.iter().map(|c| c.1 + 1).max().unwrap_or(0);
            (w, h, None)
        }
    };

    Ok(Pattern {
        name,
        comments,
        width,
        height,
        rule,
        cells,
    })
}

fn parse_header(line: &str) -> Result<(u32, u32, Option<Rule>), String> {
    let mut width = None;
    let mut height = None;
    let mut rule = None;
    for part in line.split(',') {
        let Some((key, value)) = part.split_once('=') else {
            continue;
        };
        let value = value.trim();
        match key.trim() {
            "x" => width = Some(value.parse().map_err(|_| format!("bad width '{value}'"))?),
            "y" => height = Some(value.parse().map_err(|_| format!("bad height '{value}'"))?),
            "rule" => rule = Some(Rule::parse(value)?),
            _ => {}
        }
    }
    Ok((
        width.ok_or("header is missing x")?,
        height.ok_or("header is missing y")?,
        rule,
    ))
}

fn parse_body(body: &str) -> Result<Vec<(u32, u32)>, String> {
    let mut cells = Vec::new();
    let (mut x, mut y) = (0u32, 0u32);
    let mut count: Option<u32> = None;

    for c in body.chars() {
        match c {
            '0'..='9' => {
                let d = c.to_digit(10).unwrap();
                let n = count.unwrap_or(0);
                count = Some(
                    n.checked_mul(10)
                        .and_then(|n| n.checked_add(d))
                        .ok_or("run count too large")?,
                );
            }
            'b' | '.' => {
                x += count.take().unwrap_or(1);
            }
            '$' => {
                y += count.take().unwrap_or(1);
                x = 0;
            }
            '!' => break,
            c if c.is_whitespace() => {}
            // `o` is alive; other letters are extra states in multi-state rules and count as alive here.
            c if c.is_ascii_alphabetic() => {
                let n = count.take().unwrap_or(1);
                for i in 0..n {
                    cells.push((x + i, y));
                }
                x += n;
            }
            other => return Err(format!("unexpected character '{other}' in RLE")),
        }
    }
    Ok(cells)
}

/// Encodes live cells as RLE. Cells are taken relative to their own bounding box,
/// so the output always starts at the top-left live cell.
pub fn encode(cells: &[(u32, u32)], rule: Rule, name: Option<&str>) -> String {
    let mut out = String::new();
    if let Some(name) = name {
        out.push_str("#N ");
        out.push_str(name);
        out.push('\n');
    }

    if cells.is_empty() {
        out.push_str(&format!("x = 0, y = 0, rule = {rule}\n!\n"));
        return out;
    }

    let min_x = cells.iter().map(|c| c.0).min().unwrap();
    let min_y = cells.iter().map(|c| c.1).min().unwrap();
    let max_x = cells.iter().map(|c| c.0).max().unwrap();
    let max_y = cells.iter().map(|c| c.1).max().unwrap();
    let width = max_x - min_x + 1;
    let height = max_y - min_y + 1;
    out.push_str(&format!("x = {width}, y = {height}, rule = {rule}\n"));

    let mut sorted: Vec<(u32, u32)> = cells.iter().map(|&(x, y)| (x - min_x, y - min_y)).collect();
    sorted.sort_by_key(|&(x, y)| (y, x));
    sorted.dedup();

    // Build runs as (count, tag) tokens.
    let mut tokens: Vec<(u32, char)> = Vec::new();
    let push = |tokens: &mut Vec<(u32, char)>, n: u32, tag: char| {
        if n == 0 {
            return;
        }
        if let Some(last) = tokens.last_mut() {
            if last.1 == tag {
                last.0 += n;
                return;
            }
        }
        tokens.push((n, tag));
    };

    let (mut cx, mut cy) = (0u32, 0u32);
    for (x, y) in sorted {
        if y > cy {
            push(&mut tokens, y - cy, '$');
            cy = y;
            cx = 0;
        }
        push(&mut tokens, x - cx, 'b');
        push(&mut tokens, 1, 'o');
        cx = x + 1;
    }

    // Write tokens, wrapping lines at 70 characters as is conventional.
    let mut line = String::new();
    for (n, tag) in tokens {
        let tok = if n == 1 {
            tag.to_string()
        } else {
            format!("{n}{tag}")
        };
        if line.len() + tok.len() > 70 {
            out.push_str(&line);
            out.push('\n');
            line.clear();
        }
        line.push_str(&tok);
    }
    line.push('!');
    out.push_str(&line);
    out.push('\n');
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    const GLIDER: &str =
        "#N Glider\n#C The smallest spaceship.\nx = 3, y = 3, rule = B3/S23\nbob$2bo$3o!\n";

    fn sorted(mut v: Vec<(u32, u32)>) -> Vec<(u32, u32)> {
        v.sort_by_key(|&(x, y)| (y, x));
        v
    }

    #[test]
    fn parses_glider() {
        let p = parse(GLIDER).unwrap();
        assert_eq!(p.name.as_deref(), Some("Glider"));
        assert_eq!(p.comments, vec!["The smallest spaceship."]);
        assert_eq!((p.width, p.height), (3, 3));
        assert_eq!(p.rule, Some(Rule::CONWAY));
        assert_eq!(
            sorted(p.cells),
            vec![(1, 0), (2, 1), (0, 2), (1, 2), (2, 2)]
        );
    }

    #[test]
    fn parses_multi_row_skips_and_line_breaks() {
        // Gosper glider gun, split over several lines like LifeWiki serves it.
        let gun = "x = 36, y = 9, rule = B3/S23\n\
                   24bo$22bobo$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o$2o8bo3bob\n\
                   2o4bobo$10bo5bo7bo$11bo3bo$12b2o!";
        let p = parse(gun).unwrap();
        assert_eq!((p.width, p.height), (36, 9));
        assert_eq!(p.cells.len(), 36);
        assert!(p.cells.iter().all(|&(x, y)| x < 36 && y < 9));
    }

    #[test]
    fn round_trips_through_encode() {
        let p = parse(GLIDER).unwrap();
        let text = encode(&p.cells, Rule::CONWAY, Some("Glider"));
        // Trailing dead cells in a row are dropped, which is valid (and shorter) RLE.
        assert_eq!(text, "#N Glider\nx = 3, y = 3, rule = B3/S23\nbo$2bo$3o!\n");
        let again = parse(&text).unwrap();
        assert_eq!(sorted(again.cells), sorted(p.cells));
    }

    #[test]
    fn encode_normalises_offset_and_blank_rows() {
        let cells = [(10, 10), (10, 13)];
        let text = encode(&cells, Rule::CONWAY, None);
        assert_eq!(text, "x = 1, y = 4, rule = B3/S23\no3$o!\n");
    }

    #[test]
    fn encode_wraps_long_lines() {
        let cells: Vec<_> = (0..200).map(|i| (i * 2, 0)).collect();
        let text = encode(&cells, Rule::CONWAY, None);
        assert!(text.lines().all(|l| l.len() <= 71));
        assert_eq!(parse(&text).unwrap().cells.len(), 200);
    }

    #[test]
    fn header_is_optional() {
        let p = parse("3o!").unwrap();
        assert_eq!((p.width, p.height), (3, 1));
        assert_eq!(p.rule, None);
    }

    #[test]
    fn rejects_bad_input() {
        assert!(parse("x = 3, y = 3\nbo?o!").is_err());
        assert!(parse("x = three, y = 3\no!").is_err());
    }
}
