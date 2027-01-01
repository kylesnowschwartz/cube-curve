# 1. The statistics and the charts are written in Blood and run as WebAssembly

Status: accepted, 2027-01-01

## Context

The page ranks about 540 cards, adjusts their rates, cuts tiers and draws
several charts. The project was also started to use the Blood language in a
browser.

## Decision

One Blood module, compiled to WebAssembly, reads the data file and returns
each part of the page as finished markup (summary tiles, SVG charts, the
table, the facts of one card). JavaScript only reads the form, calls the
module and handles the pointer, the tabs and the pictures.

## Rejected

- **Statistics in JavaScript with a chart library.** It is the common route,
  but it was not the purpose of the project, and it puts the method in the
  same files as the page behaviour.
- **Blood for the numbers, JavaScript for the drawing.** The two halves would
  share a wide interface of arrays. One call that returns markup is narrower.

## Consequences

- The statistics have unit tests in Blood (`just test`) and run the same in
  the browser and in Node.
- A build needs the Blood compiler, which few people have installed.
- The module writes markup from the data file, so it must replace the
  characters that mean something in HTML in every card name.
