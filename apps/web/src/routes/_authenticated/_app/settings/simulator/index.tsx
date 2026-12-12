import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
} from '@conways-game-of-life/ui'
import { createFileRoute } from '@tanstack/react-router'

import {
  CELL_COLORS,
  type CellColor,
  GRID_SIZES,
  RULES,
  SHORTCUTS,
  resetSimulatorSettings,
  setSimulatorSetting,
  useSimulatorSettings,
} from '~/lib/life/simulatorSettings'
import {
  type Choice,
  ChoiceGroup,
  SettingRow,
  SettingsSection,
} from '../-components/SettingsSection'
import { SPEED_MAX, SPEED_MIN } from '../../simulator/-components/lifeSession'

function Swatch({ css }: { css: string }) {
  return (
    <span
      aria-hidden
      className="inline-block size-3 border"
      style={{ background: css || 'var(--foreground)' }}
    />
  )
}

function SimulatorSettingsPage() {
  const s = useSimulatorSettings()
  const colorChoices: Choice<CellColor>[] = CELL_COLORS.map((c) => ({
    value: c.id,
    label: c.label,
    hint: c.hint,
    icon: () => <Swatch css={c.css} />,
  }))

  return (
    <>
      <SettingsSection
        title="Starting the simulator"
        description="What the simulator uses each time it opens. You can still change everything from its toolbar."
        action={
          <Button size="sm" variant="outline" onClick={resetSimulatorSettings}>
            Reset
          </Button>
        }
      >
        <SettingRow id="default-size" label="Grid size" description="Cells across and down.">
          <Select value={s.gridSize} onValueChange={(v) => setSimulatorSetting('gridSize', v)}>
            <SelectTrigger id="default-size" className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GRID_SIZES.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.width} × {g.height}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          id="default-wrap"
          label="Wrap edges"
          description="Cells leaving one side come back on the other. Off, the border is permanently dead."
        >
          <Switch
            id="default-wrap"
            checked={s.wrap}
            onCheckedChange={(v) => setSimulatorSetting('wrap', v)}
          />
        </SettingRow>
        <SettingRow
          id="default-rule"
          label="Rule"
          description="Patterns that name a rule still use their own."
        >
          <Select value={s.rule} onValueChange={(v) => setSimulatorSetting('rule', v)}>
            <SelectTrigger id="default-rule" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RULES.map((r) => (
                <SelectItem key={r.rule} value={r.rule}>
                  {r.name} <span className="font-mono text-xs text-muted-foreground">{r.rule}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          id="default-speed"
          label="Speed"
          description={`${s.speed} generations per second.`}
        >
          <Slider
            id="default-speed"
            className="w-40 pt-2"
            min={SPEED_MIN}
            max={SPEED_MAX}
            step={1}
            value={[s.speed]}
            onValueChange={([v]) => setSimulatorSetting('speed', v ?? s.speed)}
            aria-label="Default speed in generations per second"
          />
        </SettingRow>
        <SettingRow
          id="default-pattern"
          label="Open with the glider gun"
          description="Off, the simulator opens on an empty grid."
        >
          <Switch
            id="default-pattern"
            checked={s.startWithPattern}
            onCheckedChange={(v) => setSimulatorSetting('startWithPattern', v)}
          />
        </SettingRow>
      </SettingsSection>

      <SettingsSection title="Cells" description="How cells are drawn, on every grid in the app.">
        <ChoiceGroup
          name="cell-color"
          label="Live cell colour"
          value={s.cellColor}
          choices={colorChoices}
          onChange={(v) => setSimulatorSetting('cellColor', v)}
        />
        <SettingRow
          id="grid-lines"
          label="Grid lines"
          description="Shown between cells once you zoom in far enough."
        >
          <Switch
            id="grid-lines"
            checked={s.gridLines}
            onCheckedChange={(v) => setSimulatorSetting('gridLines', v)}
          />
        </SettingRow>
      </SettingsSection>

      <SettingsSection
        title="Keyboard shortcuts"
        description="In the simulator, when you are not typing in a field."
      >
        <dl className="divide-y border">
          {SHORTCUTS.map((sc) => (
            <div key={sc.action} className="flex items-center justify-between gap-4 px-3 py-2">
              <dt className="text-sm">{sc.action}</dt>
              <dd className="flex gap-1">
                {sc.keys.map((k) => (
                  <kbd
                    key={k}
                    className="inline-flex h-6 min-w-6 items-center justify-center border bg-muted px-1.5 font-sans text-xs font-medium text-muted-foreground"
                  >
                    {k}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </SettingsSection>
    </>
  )
}

export const Route = createFileRoute('/_authenticated/_app/settings/simulator/')({
  component: SimulatorSettingsPage,
})
