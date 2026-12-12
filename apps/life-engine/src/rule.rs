//! Life-like rules in B/S notation, e.g. `B3/S23` for Conway's Game of Life.

use std::fmt;

/// A Life-like rule: which neighbour counts make a dead cell be born,
/// and which keep a live cell alive. Bit `n` set means "n neighbours".
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Rule {
    pub birth: u16,
    pub survive: u16,
}

impl Rule {
    /// Conway's Game of Life, B3/S23.
    pub const CONWAY: Rule = Rule {
        birth: 1 << 3,
        survive: (1 << 2) | (1 << 3),
    };

    /// Parses `B3/S23`, `b3/s23`, `B3S23` or the older `23/3` (survive/birth) notation.
    pub fn parse(input: &str) -> Result<Rule, String> {
        let s: String = input.chars().filter(|c| !c.is_whitespace()).collect();
        let upper = s.to_ascii_uppercase();
        if upper.is_empty() {
            return Err("empty rule".into());
        }

        let digits_to_mask = |part: &str| -> Result<u16, String> {
            let mut mask = 0u16;
            for c in part.chars() {
                let n = c
                    .to_digit(10)
                    .filter(|n| *n <= 8)
                    .ok_or_else(|| format!("invalid neighbour count '{c}' in rule '{input}'"))?;
                mask |= 1 << n;
            }
            Ok(mask)
        };

        if let Some(rest) = upper.strip_prefix('B') {
            // B…/S… or B…S…
            let s_pos = rest
                .find('S')
                .ok_or_else(|| format!("rule '{input}' is missing the S part"))?;
            let birth = rest[..s_pos].trim_end_matches('/');
            let survive = &rest[s_pos + 1..];
            return Ok(Rule {
                birth: digits_to_mask(birth)?,
                survive: digits_to_mask(survive)?,
            });
        }

        if let Some(rest) = upper.strip_prefix('S') {
            // S…/B…
            let b_pos = rest
                .find('B')
                .ok_or_else(|| format!("rule '{input}' is missing the B part"))?;
            let survive = rest[..b_pos].trim_end_matches('/');
            let birth = &rest[b_pos + 1..];
            return Ok(Rule {
                birth: digits_to_mask(birth)?,
                survive: digits_to_mask(survive)?,
            });
        }

        // Legacy "23/3": survive/birth.
        let (survive, birth) = upper
            .split_once('/')
            .ok_or_else(|| format!("unrecognised rule '{input}'"))?;
        Ok(Rule {
            birth: digits_to_mask(birth)?,
            survive: digits_to_mask(survive)?,
        })
    }

    #[inline(always)]
    pub fn next_state(&self, alive: bool, neighbours: u8) -> bool {
        let mask = if alive { self.survive } else { self.birth };
        mask & (1 << neighbours) != 0
    }
}

impl Default for Rule {
    fn default() -> Self {
        Rule::CONWAY
    }
}

impl fmt::Display for Rule {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let digits = |mask: u16| -> String {
            (0..=8)
                .filter(|n| mask & (1 << n) != 0)
                .map(|n| char::from(b'0' + n as u8))
                .collect()
        };
        write!(f, "B{}/S{}", digits(self.birth), digits(self.survive))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_common_notations() {
        assert_eq!(Rule::parse("B3/S23").unwrap(), Rule::CONWAY);
        assert_eq!(Rule::parse("b3/s23").unwrap(), Rule::CONWAY);
        assert_eq!(Rule::parse("B3S23").unwrap(), Rule::CONWAY);
        assert_eq!(Rule::parse("S23/B3").unwrap(), Rule::CONWAY);
        assert_eq!(Rule::parse("23/3").unwrap(), Rule::CONWAY);
    }

    #[test]
    fn round_trips_highlife() {
        let r = Rule::parse("B36/S23").unwrap();
        assert_eq!(r.to_string(), "B36/S23");
    }

    #[test]
    fn rejects_garbage() {
        assert!(Rule::parse("").is_err());
        assert!(Rule::parse("B9/S23").is_err());
        assert!(Rule::parse("hello").is_err());
    }
}
