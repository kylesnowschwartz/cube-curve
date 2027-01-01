# 8. The site publishes 17Lands card data under the 17Lands usage guidelines

Status: accepted, 2027-01-01. Open: 17Lands has not yet answered our message.

## Context

The card data comes from [17Lands](https://www.17lands.com/card_data). Its
data files carry a notice that the data is only for use on 17Lands.com and
that only the public datasets are for outside use. The notice links to the
[usage guidelines](https://www.17lands.com/usage_guidelines), which allow a
site that builds on the card data under conditions, and to the terms of
service, which forbid publishing the content.

## Decision

The site is public and follows the usage guidelines:

- It cites 17Lands with a link, at the top of the page, with no suggestion of
  endorsement.
- It shows no cube run before the run's 7th day.
- `scripts/fetch-live.sh` makes 15 requests with pauses, and only when a
  person runs it. A scheduled download needs permission from 17Lands first.
- The repository holds no data files.

We sent 17Lands a message with a link to the site on 2027-01-01. We remove
the data from the site if 17Lands objects.

## Rejected

- **Keep the page private.** An earlier rule of this project said so. It was
  written from the notice alone, before anyone read the guidelines.
- **Use only the public datasets.** They are clearly permitted, but they can
  be a year old and hold an older cube list.
- **Wait for an answer before publishing.** The guidelines describe this use,
  and a link to a working site makes the question concrete.

## Consequences

- The notice, the guidelines and the terms do not fully agree, so the
  permission is not certain until 17Lands answers.
- The data on the site is as old as the last manual download.
