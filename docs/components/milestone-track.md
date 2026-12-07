# MilestoneTrack

A continuous progress track annotated with proportional milestone segments, staggered threshold labels, optional phase captions, and tethered entity markers above the bar.

## When to use

Use `MilestoneTrack` when work advances along a numeric scale (`0..max`) with named thresholds (such as rollout gates, compatibility tiers, or benchmark milestones) and optionally multiple competing or parallel items positioned along the same scale.

- Use [Progress](../api/progress.md) for a single-value task bar without milestones.
- Use [Stepper](../api/stepper.md) for discrete sequential steps without a continuous numeric scale.

## Behaviour

- **Milestone staggering**: thresholds spaced closer than 14% alternate across two rows below the track so labels remain legible. Below `34rem` container width, labels reflow into a responsive grid.
- **Tethered markers**: markers anchor via curved leader stems to their exact `value` on the bar while fanning their circular pins apart so neighbouring items do not overlap. Set `highlighted` on the active or leading marker to show its callout pill.
- **Palette & accessibility**: uses the active palette's `--accent` / `--accent-2` tokens (or a semantic `tone`), exposes `role="progressbar"` semantics, and keeps interactive markers keyboard-focusable with hover/focus tooltips.
