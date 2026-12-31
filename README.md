# Dustwave

**[Play Last Light in your browser →](https://byte-vesper.github.io/Dustwave/)** &nbsp; · &nbsp; [Download the full 14.3 beta](https://github.com/Byte-Vesper/Dustwave/releases/download/v14.3.0-beta.1/Dustwave-Beta-14.3.zip) &nbsp; · &nbsp; [Release notes](https://github.com/Byte-Vesper/Dustwave/releases/tag/v14.3.0-beta.1)

Three cases of medicine are headed for a broken bridge. One of you has a map. The other has a radio. You both made promises about who gets the shipment. What will you do if only one case makes it?

[![Last Light. Start a solo or pass-and-play story in your browser.](docs/last-light.png)](https://byte-vesper.github.io/Dustwave/)

## Choose how to play

| | Browser short | Full game |
| --- | --- | --- |
| Get started | [Play now](https://byte-vesper.github.io/Dustwave/) or open **PLAY NOW.html** offline | [Download the ZIP](https://github.com/Byte-Vesper/Dustwave/releases/download/v14.3.0-beta.1/Dustwave-Beta-14.3.zip) and open **START HERE.html** |
| Players | Solo or two people passing one device | A computer with a phone or two phones on trusted Wi-Fi |
| Setup | A browser with JavaScript | One computer running Docker and Compose v2 |
| Story | Last Light, two connected scenes | Last Light, Dead Air and your own adventures |
| Progress | Refresh to start over | Local campaign saves and backups |

Neither version needs a rulebook or AI model for the opening adventure. A compatible local AI can run freeform turns in the full game.

## Try the five-minute story

Pick **Play solo** for a simulated partner or **Pass & play** for two people. On a shared device, look away during your partner’s turn. Tap **Send radio tip** to pass along the displayed message. Your field note and promise stay on your own screen. Exchange both tips to find a third crossing.

The lead rolls two dice. If at least one scores, the helper’s die can contribute. The helper’s choice always matters. Rescue a wounded rider to get past the toll or protect the cargo in case the crossing fails.

Swap roles at the clinic. An action point from the bridge buys a third die. Agree on a destination together. If your votes differ, talk it over and reconsider. Three endings reflect your route, the condition of the shipment and the people you helped.

The browser game runs in one tab. It sends no game actions or clues to a server. The full game and feedback links open GitHub when you choose them.

## Start a saved table

1. Extract the [beta ZIP](https://github.com/Byte-Vesper/Dustwave/releases/download/v14.3.0-beta.1/Dustwave-Beta-14.3.zip). On Windows, start Docker Desktop in Linux container mode and run **Start Dustwave.cmd**. Choose **1** for computer only or **2** for phones. For other systems see [Docker commands](kit/README.md#docker-commands).
2. Enter two different nicknames and choose **Set up AI later**. For separate phones, open **Phones** on the host, use the displayed address on each phone and approve the matching device labels.
3. Choose **First session → Practice together** on both devices. In guided **Dead Air**, tap a choice directly or use **Plan together** to propose a move. Your partner can decline or agree and contribute a complementary skill on a test.

The admin address stays on the computer. Phone mode uses plain HTTP on your trusted local network. Keep both ports off the public internet. To stop the game and keep your saves use **Stop Dustwave.cmd** or `docker compose stop`. See [the host guide](kit/README.md) for updates, imports, backups and local AI.

## Help shape the beta

Try starting without coaching, even if you've never played a tabletop game. Tell us the first step where you were unsure what to do. Did a clue change your plan? Was it clear who should roll and how to settle different votes?

- [Share your experience](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml) or [report a bug](https://github.com/Byte-Vesper/Dustwave/issues/new?template=bug.yml). Setup failures are useful too.
- Treat GitHub issues as public. Leave out names, IP addresses, keys, logs, screenshots, campaign saves, book text and feedback JSON. The optional offline feedback form saves a file locally and sends nothing on its own.

## What's included

This is an independent fan project for two players using Fallout 2d20 mechanics. It comes with original practice and guided scenarios. Bring your own permitted references for additional material. Commercial books, official adventures, personal servers and existing campaigns are excluded. This project is unaffiliated with the game publishers.

[Host guide and troubleshooting](kit/README.md) · [Source, checks and packaging](docs/testing.md)
