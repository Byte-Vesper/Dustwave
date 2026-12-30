# Dustwave

**A two-player wasteland tabletop game for your phones.** One computer hosts the table. Each player sees their own clues, decides what to share and rolls with their partner.

[**Download Dustwave 14.0 beta**](https://github.com/Byte-Vesper/Dustwave/releases/download/v14.0.0-beta.1/Dustwave-Friends-14.0.zip) · [Release notes](https://github.com/Byte-Vesper/Dustwave/releases/tag/v14.0.0-beta.1) · [Report a problem](https://github.com/Byte-Vesper/Dustwave/issues/new?template=bug.yml) · [Share playtest feedback](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml)

A convoy is heading for a broken bridge. One of you can reach the warning lights. The other has a map. Can you save the last truck?

<p>
  <img src="docs/welcome.png" width="28%" alt="First session menu on a phone">
  <img src="docs/choose.png" width="28%" alt="Lead player choosing between repairing the wire and talking the crew across">
  <img src="docs/result.png" width="28%" alt="Two lead dice and a successful assist, with each die explained">
</p>

## Your first ten minutes

You need one computer with Docker and Compose v2. On Windows use Docker Desktop running Linux containers. The first build downloads dependencies. You can practice solo on the computer or bring a second player on the same trusted Wi-Fi. **No AI model or rulebook is required to start.**

1. Download the [beta ZIP](https://github.com/Byte-Vesper/Dustwave/releases/download/v14.0.0-beta.1/Dustwave-Friends-14.0.zip) and extract the whole folder. Open **START HERE.html** for illustrated setup help and an offline feedback form.
2. On Windows, start Docker Desktop and run **Start Dustwave.cmd**. Choose **1** for computer only or **2** for phones. On macOS or Linux use the [Docker commands](kit/README.md#docker-commands).
3. Give your players different nicknames and choose **Set up AI later**. For two phones, open **Phones** on the host, use the displayed player address on each phone and approve the two matching device labels.
4. Choose **First session → Practice together** on both devices. Try **Last Light**, roll together and swap roles. On your own, pick **Practice on my own**.
5. Open **Game** to start **Dead Air**. Discuss the first choice and have one player tap it. For freeform play, the host can connect a compatible local model later.

The computer's admin address stays on the computer. Phone mode uses plain HTTP on your trusted local network. Keep both ports off the public internet. Use **Stop Dustwave.cmd** or `docker compose stop` to stop the game and retain your campaign.

## Help shape the beta

Try starting without coaching, even if you've never played a tabletop game. Tell us the first step where you were unsure what to do. Did you know who should roll, how the assist counted and what to do after practice?

- [Share your experience](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml) or [report a bug](https://github.com/Byte-Vesper/Dustwave/issues/new?template=bug.yml). Setup failures are useful too.
- Treat GitHub issues as public. Leave out names, IP addresses, keys, logs, screenshots, campaign saves, book text and feedback JSON. The optional offline feedback form saves a file locally and sends nothing on its own.

## What's included

This is an independent fan project for two players using Fallout 2d20 mechanics. It comes with original practice and guided scenarios. Bring your own permitted references for additional material. Commercial books, official adventures, personal servers and existing campaigns are excluded. This project is unaffiliated with the game publishers.

[Host guide and troubleshooting](kit/README.md) · [Source, checks and packaging](docs/testing.md)
