import React, { useMemo, useState } from 'react';
import {
  Aperture, Camera, Check, HelpCircle, RotateCcw,
  ShieldAlert, SlidersHorizontal, Sun, Wand2, X
} from 'lucide-react';

const softControls = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100, group: 'light', help: 'Lift or lower the image brightness.' },
  { key: 'contrast', label: 'Contrast', min: -100, max: 100, group: 'image', help: 'Change the separation between light and dark areas.' },
  { key: 'saturation', label: 'Color', min: -100, max: 100, group: 'color', help: 'Make colors more vivid or more muted.' },
  { key: 'sharpness', label: 'Sharpness', min: 0, max: 100, group: 'image', help: 'Add edge detail. High values can make noise more visible.' },
  { key: 'ringLight', label: 'Screen light', min: 0, max: 100, group: 'light', help: 'Adds a soft software glow to the picture.' },
];

const tabs = [
  { id: 'all', label: 'All controls', icon: SlidersHorizontal },
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'color', label: 'Color', icon: Aperture },
  { id: 'image', label: 'Image', icon: Camera },
  { id: 'other', label: 'Other', icon: HelpCircle },
];

const labels = {
  brightness: ['Brightness', 'Camera sensor brightness.'],
  contrast: ['Contrast', 'Adjusts the camera sensor contrast.'],
  saturation: ['Saturation', 'Adjusts the strength of camera colors.'],
  hue: ['Hue', 'Shifts the camera color tone.'],
  gain: ['Gain', 'Raises sensor sensitivity; more gain can add image noise.'],
  gamma: ['Gamma', 'Adjusts midtone brightness.'],
  sharpness: ['Sharpness', 'In-camera edge enhancement.'],
  backlight_compensation: ['Backlight compensation', 'Helps expose a subject in front of a bright background.'],
  white_balance_automatic: ['Auto white balance', 'Let the camera correct color temperature automatically.'],
  white_balance_temperature: ['White balance temperature', 'Manual color temperature, when auto white balance is off.'],
  auto_exposure: ['Auto exposure', 'Let the camera set exposure automatically.'],
  exposure_time_absolute: ['Exposure time', 'Longer exposure brightens the image and can add motion blur.'],
  exposure_dynamic_framerate: ['Exposure priority', 'Allow frame rate to change to maintain exposure.'],
  power_line_frequency: ['Flicker reduction', 'Choose your local mains frequency to reduce indoor light flicker.'],
};

function categoryFor(key) {
  if (/brightness|backlight|exposure|gain|gamma/i.test(key)) return 'light';
  if (/saturation|hue|white_balance/i.test(key)) return 'color';
  if (/contrast|sharpness/i.test(key)) return 'image';
  return 'other';
}

function labelFor(key) {
  return labels[key] || [key.replace(/_/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase()), 'Camera hardware control.'];
}

function formatControlValue(control) {
  const option = control.menu?.find(item => item.value === control.value);
  if (option) return option.label;
  if (control.type === 'bool') return control.value ? 'On' : 'Off';
  if (control.key === 'exposure_time_absolute') return `${control.value} ms`;
  if (control.key === 'white_balance_temperature') return `${control.value} K`;
  return String(control.value ?? '—');
}

function SectionHeading({ icon: Icon, title, hint, tag }) {
  return (
    <div className="adjust-section-heading">
      <div className="adjust-section-icon"><Icon size={15} /></div>
      <div className="adjust-section-copy">
        <div className="adjust-section-title">{title}</div>
        <div className="adjust-section-hint">{hint}</div>
      </div>
      {tag && <span className="hw-tag">{tag}</span>}
    </div>
  );
}

function HardwareRow({ control, onChange }) {
  const [expanded, setExpanded] = useState(false);
  const [pendingValue, setPendingValue] = useState(control.value);
  const [pendingBool, setPendingBool] = useState(Boolean(control.value));
  const [name, help] = labelFor(control.key);
  const inactive = control.inactive;
  const hasRange = Number.isFinite(control.min) && Number.isFinite(control.max) && control.max > control.min;
  const isMenu = control.type === 'menu' || control.type === 'integer_menu';

  React.useEffect(() => {
    setPendingValue(control.value);
    setPendingBool(Boolean(control.value));
  }, [control.value]);

  const save = value => {
    if (inactive || value === control.value) return;
    onChange(control.key, value);
  };

  return (
    <div className={`hardware-row ${inactive ? 'is-inactive' : ''}`}>
      <div className="hardware-row-main">
        <div className="hardware-row-copy">
          <div className="hardware-row-title">
            <span>{name}</span>
            <button className="help-icon" type="button" aria-label={`About ${name}`} aria-expanded={expanded} onClick={() => setExpanded(open => !open)}>
              <HelpCircle size={13} />
            </button>
          </div>
          <div className="hardware-row-subtitle">
            {inactive ? 'Unavailable while automatic mode is on' : help}
          </div>
        </div>
        <div className="hardware-row-value">{formatControlValue(control)}</div>
      </div>

      {control.type === 'bool' ? (
        <button
          type="button"
          className={`camza-switch ${pendingBool ? 'on' : ''}`}
          role="switch"
          aria-checked={pendingBool}
          aria-label={name}
          disabled={inactive}
          onClick={() => {
            const next = !pendingBool;
            setPendingBool(next);
            save(Number(next));
          }}
        >
          <span />
        </button>
      ) : isMenu && control.menu?.length ? (
        <select
          className="hardware-menu"
          aria-label={name}
          value={control.value}
          disabled={inactive}
          onChange={event => save(Number(event.target.value))}
        >
          {control.menu.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : hasRange ? (
        <div className="hardware-slider-line">
          <input
            type="range"
            min={control.min}
            max={control.max}
            step={control.step || 1}
            value={pendingValue ?? control.min}
            disabled={inactive}
            aria-label={name}
            className="control-slider hardware-slider"
            onChange={event => setPendingValue(Number(event.target.value))}
            onPointerUp={() => save(Number(pendingValue))}
            onKeyUp={() => save(Number(pendingValue))}
            onBlur={() => save(Number(pendingValue))}
          />
          {control.default != null && (
            <button className="mini-reset" type="button" disabled={inactive || control.value === control.default}
              title={`Restore default (${control.default})`} onClick={() => { setPendingValue(control.default); save(control.default); }}>
              <RotateCcw size={12} />
            </button>
          )}
        </div>
      ) : (
        <div className="hardware-unsupported">This control is read-only.</div>
      )}
      {expanded && <div className="hardware-help-detail">{help}</div>}
    </div>
  );
}

export default function ManualAdjustPanel({
  manualControls,
  onChangeControl,
  onReset,
  onClose,
  onApplyAutoMagic,
  onApplyAntiBlowout,
  hardwareControls,
  onChangeHardwareControl
}) {
  const [activeTab, setActiveTab] = useState('all');
  const filteredSoft = useMemo(() => softControls.filter(control => activeTab === 'all' || activeTab === control.group), [activeTab]);
  const filteredHardware = useMemo(() => (hardwareControls || []).filter(control => (
    activeTab === 'all' || activeTab === categoryFor(control.key)
  )), [activeTab, hardwareControls]);
  const hardwareGroups = useMemo(() => {
    const groups = new Map();
    filteredHardware.forEach(control => {
      const group = categoryFor(control.key);
      groups.set(group, [...(groups.get(group) || []), control]);
    });
    return groups;
  }, [filteredHardware]);
  const groupNames = { light: 'Light & exposure', color: 'Color', image: 'Image detail', other: 'More camera settings' };
  const groupIcons = { light: Sun, color: Aperture, image: Camera, other: HelpCircle };

  return (
    <aside className="side-drawer wide controls-drawer" aria-label="Camera controls">
      <div className="drawer-header controls-header">
        <div className="drawer-header-left">
          <div className="controls-header-icon"><SlidersHorizontal size={17} /></div>
          <div>
            <span className="controls-title">Camera controls</span>
            <span className="controls-subtitle">Fine-tune the picture</span>
          </div>
        </div>
        <div className="controls-header-actions">
          <button className="icon-btn" title="Reset software adjustments" aria-label="Reset software adjustments" onClick={onReset}>
            <RotateCcw size={15} />
          </button>
          <button className="icon-btn" title="Close controls" aria-label="Close controls" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
      </div>

      <div className="drawer-body controls-body">
        <div className="controls-intro">
          <div className="controls-intro-mark"><Camera size={20} /></div>
          <div>
            <div className="controls-intro-title">Make the picture yours</div>
            <div className="controls-intro-copy">Hardware settings apply directly to your camera.</div>
          </div>
        </div>

        <div className="quick-actions-grid">
          <button className="quick-action" onClick={onApplyAntiBlowout} title="Reduce exposure for a very bright background">
            <span className="quick-action-icon warm"><ShieldAlert size={16} /></span>
            <span><strong>Balance exposure</strong><small>For bright backgrounds</small></span>
          </button>
          <button className="quick-action" onClick={onApplyAutoMagic} title="Apply a gentle software image adjustment">
            <span className="quick-action-icon cool"><Wand2 size={16} /></span>
            <span><strong>Auto enhance</strong><small>Gentle software tuning</small></span>
          </button>
        </div>

        <div className="adjust-tabs" role="tablist" aria-label="Control categories">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} type="button" role="tab" aria-selected={activeTab === tab.id}
                className={`adjust-tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>
                <Icon size={13} /><span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {filteredSoft.length > 0 && (
          <section className="adjust-card">
            <SectionHeading icon={SlidersHorizontal} title="Software adjustments" hint="Changes the preview only" />
            <div className="soft-adjustments-list">
              {filteredSoft.map(({ key, label, min, max, help }) => {
                const value = manualControls[key] ?? 0;
                return (
                  <div className="control-group polished-control" key={key}>
                    <div className="control-label">
                      <span>{label}<small>{help}</small></span>
                      <span className="adjustment-value">{value > 0 && min < 0 ? '+' : ''}{value}%</span>
                    </div>
                    <input type="range" min={min} max={max} step="1" value={value}
                      aria-label={label} className="control-slider"
                      onChange={event => onChangeControl(key, Number(event.target.value))} />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {hardwareControls?.length > 0 && (
          <>
            {[...hardwareGroups.entries()].map(([group, controls]) => {
              const Icon = groupIcons[group] || Camera;
              return (
                <section className="adjust-card hardware-card" key={group}>
                  <SectionHeading icon={Icon} title={groupNames[group] || group} hint="Camera sensor" tag="V4L2" />
                  <div className="hardware-controls-list">
                    {controls.map(control => <HardwareRow key={control.key} control={control} onChange={onChangeHardwareControl} />)}
                  </div>
                </section>
              );
            })}
            {filteredHardware.length === 0 && (
              <div className="controls-empty"><HelpCircle size={18} /><span>No hardware controls in this category.</span></div>
            )}
          </>
        )}

        {(!hardwareControls || hardwareControls.length === 0) && (
          <div className="controls-empty"><HelpCircle size={18} /><span>Camera hardware controls are not available for this device.</span></div>
        )}
        <div className="controls-footnote"><Check size={13} /> Settings depend on the camera model. Some controls may be automatic.</div>
      </div>
    </aside>
  );
}
