# 11. Card pictures load from Scryfall's image server with stored addresses

Status: accepted, 2027-01-01

## Context

A card name alone is not enough for most players, so the hover card and
Compare show the picture of the card. The first version asked the Scryfall
API for each picture when the pointer reached a card, and the picture came
late.

## Decision

`just fetch` looks up the picture address of every card once (about 8
requests to the Scryfall API) and saves the addresses in
`web/data/images.json`. The page loads each picture straight from Scryfall's
image server. It loads the small size of the cards on screen ahead of time
and the normal size when the pointer rests on a card or near it.

## Rejected

- **A call to the Scryfall API for each hover.** Slow, and one request for
  each card for each visitor.
- **Copies of the pictures on our site.** About 540 image files to store and
  keep current, and the pictures are not ours to host.

## Consequences

- Pictures need a network connection to Scryfall.
- A reader with the browser's data-saving setting gets no pictures ahead of
  time.
- The page credits Scryfall and carries the Wizards of the Coast fan content
  notice.
