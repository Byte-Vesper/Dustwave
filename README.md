# Dustwave

**[Play Last Light in your browser →](https://byte-vesper.github.io/Dustwave/)** &nbsp; · &nbsp; [Download the full 16.0 beta](https://github.com/Byte-Vesper/Dustwave/releases/download/v16.0.0-beta.1/Dustwave-Beta-16.0.zip) &nbsp; · &nbsp; [Release notes](https://github.com/Byte-Vesper/Dustwave/releases/tag/v16.0.0-beta.1)

Three cases of medicine are headed for a broken bridge. One of you has a map. The other has a radio. You both made promises about who gets the shipment. What will you do if only one case makes it?

[![Last Light. Start a solo or pass-and-play story in your browser.](docs/last-light.png)](https://byte-vesper.github.io/Dustwave/)

## New in 16.0 · The long memory

**In Last Light**, listen for three taps at the bridge. Someone knows what they mean. A favor earned there can open another way into the clinic. Calling it in early changes who can help you in the yard.

**At a saved table**, try something the GM didn’t suggest. Pass yourself off as a courier, use a belt as a drive chain or offer to repair a pump for passage. Dustwave gives the GM directions for playing out the particular approach and keeps the usual rules for rolls and consequences.

**Scene → My story** shows moments from your character’s public history. Choose **Keep in play** between turns to give one priority when it fits. A later scene can bring the original choice back into play. The two passages appear together with the round and session they came from.

[How continuity works](kit/README.md#my-story)

## Invite a friend

Try **Last Light** together on separate phones. One computer runs the short on your trusted Wi-Fi using Node.js 24 or newer. Neither phone needs an installation. This mode works independently of the saved game and Docker.

1. Extract the [beta ZIP](https://github.com/Byte-Vesper/Dustwave/releases/download/v16.0.0-beta.1/Dustwave-Beta-16.0.zip). Open **Start Rooms.cmd** or run `node rooms150.mjs` and select your home network.
2. On your phone, open the address it prints and tap **Create private room**. Share your one-use link privately. The link expires after 15 minutes.
3. Your friend opens it on the same Wi-Fi and taps **Join as Finch**. Keep both tabs open. Reload the original tab to reconnect. Rooms last up to two hours.

[How invitations and room privacy work](kit/README.md#private-two-phone-practice)

## Choose how to play

| | Browser short | Full game |
| --- | --- | --- |
| Get started | [Play now](https://byte-vesper.github.io/Dustwave/) or open **PLAY NOW.html** offline | [Download the ZIP](https://github.com/Byte-Vesper/Dustwave/releases/download/v16.0.0-beta.1/Dustwave-Beta-16.0.zip) and open **START HERE.html** |
| Players | Solo, pass & play or two phones on trusted Wi-Fi | A computer with a phone or two phones on trusted Wi-Fi |
| Setup | Just a browser for solo or pass play. Node.js 24+ on one computer for separate screens | One computer running Docker and Compose v2 |
| Story | Last Light, three connected scenes | Last Light, Dead Air and your own adventures |
| Progress | Solo and pass play reset on refresh. Rooms resume in the same tab | Local campaign saves and backups |

Neither version needs a rulebook or AI model for the opening adventure. A compatible local AI can run freeform turns in the full game.

## Play your first adventure in about eight minutes

Pick **Play solo** for a simulated partner or **Pass & play** for two people. Meet Rowan Pike and Finch Hale. Each can be a **Road mechanic** who excels at Repair and Science or a **Caravan scout** who excels at Speech, Survival and Small Guns.

**1. Cross the bridge.** On a shared device, look away during your partner’s turn. Tap **Send radio tip** to pass along the displayed message. Your field note and promise stay on your own screen. Exchange both tips to find a third crossing.

The lead rolls two dice. If at least one scores, the helper’s die can contribute. The helper’s choice always matters. Rescue a wounded rider to get past the toll or protect the cargo in case the crossing fails.

**2. Save the medicine.** Swap roles at the clinic. An action point from the bridge buys a third die. Agree on a destination together. If your votes differ, talk it over and reconsider. The delivery is settled once you agree.

**3. Defend the mast.** Finch chooses a favor. Nix, Mae and Ruth remember what you did for them. Rowan takes the first turn. You can spend ammunition or use Science to shut down the yard gun. Keep the mast standing for two turns to stay on the air. Even if the mast falls, you’ll see what became of the people you met.

In solo play, you control both crew members during the defense. On two phones, each player controls their own character. Last Light uses temporary characters and never changes a campaign save.

Solo and pass play run in one tab without sending actions or clues anywhere. Wi-Fi rooms synchronize through the computer running the short. The full game and feedback links open GitHub when you choose them.

## Start a saved table

1. Extract the [beta ZIP](https://github.com/Byte-Vesper/Dustwave/releases/download/v16.0.0-beta.1/Dustwave-Beta-16.0.zip). On Windows, start Docker Desktop in Linux container mode and run **Start Dustwave.cmd**. Choose **1** for computer only or **2** for phones. For other systems see [Docker commands](kit/README.md#docker-commands).
2. Enter two different nicknames and choose **Set up AI later**. For separate phones, open **Phones** on the host, choose **Create Player 2 link** and share it privately. The host must still approve the matching device label. The ordinary address also works for either player.
3. Choose **First session → Practice together** on both devices. In guided **Dead Air**, tap a choice directly or use **Plan together** to propose a move. Your partner can decline or agree and contribute a complementary skill on a test. Nell remembers who helped her on the phone. Earning her trust can make the final broadcast easier.

The admin address stays on the computer. Phone mode uses plain HTTP on your trusted local network. Keep both ports off the public internet. To stop the game and keep your saves use **Stop Dustwave.cmd** or `docker compose stop`. See [the host guide](kit/README.md) for updates, imports, backups and local AI.

## Help shape the beta

Try starting without coaching, even if you've never played a tabletop game. Tell us the first step where you were unsure what to do. Did a clue change your plan? Was it clear who should roll and how to settle different votes?

- [Share your experience](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml) or [report a bug](https://github.com/Byte-Vesper/Dustwave/issues/new?template=bug.yml). Setup failures are useful too.
- Treat GitHub issues as public. Leave out names, IP addresses, keys, logs, screenshots, campaign saves, book text and feedback JSON. The optional offline feedback form saves a file locally and sends nothing on its own.

## What's included

This is an independent fan project for two players using Fallout 2d20 mechanics. It comes with original practice and guided scenarios. Bring your own permitted references for additional material. Commercial books, official adventures, personal servers and existing campaigns are excluded. This project is unaffiliated with the game publishers.

[Host guide and troubleshooting](kit/README.md) · [Source, checks and packaging](docs/testing.md)
