# 10. The page has three zones, folder tabs and hidden explanations

Status: accepted, 2027-01-01

## Context

The first page put every control, figure, chart and paragraph of explanation
in one column. A new reader could not tell the controls from the results, and
did not see that the chart names were tabs.

## Decision

- **Three named zones:** "Showing" (the choices), "At a glance" (the summary
  figures) and "Views" (the charts, the table and Compare). On a wide screen
  the choices sit in a rail at the side.
- **Folder tabs** on a tinted strip. The open tab has the colour of the panel
  below it.
- **One look for one job:** every choice looks like a choice and every help
  control is the same "?" button.
- **Explanations hidden by default**, behind "?" buttons or a closed "How to
  read this". The method has its own page, [the guide](../guide.md).
- **A chart opens larger in a popup** on the same page, with zoom that moves
  the marks apart and keeps their size.

## Rejected

- **A side rail at every width.** It leaves too little room for the charts on
  a phone.
- **Plain text tabs with an underline.** Readers did not see them as tabs.
- **Boxes with a thick or coloured border on one side** for notes. The owner
  of the project reads that style as machine-made.
- **A larger chart in a new browser tab.** It takes the reader away from
  their choices.

## Consequences

- A reader who wants the reasons must press a button or open the guide.
- The rules are in `AGENTS.md`, which coding agents and contributors read
  before they change the page.
