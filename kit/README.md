# Dustwave 16.0 · Two-player beta

**Try the short first.** Open **PLAY NOW.html** in a browser. Play Last Light by yourself or pass a device between two players. The first roll changes the second scene. A refresh starts over. For phones that cannot open local HTML, [play the same short online](https://byte-vesper.github.io/Dustwave/).

## Private two-phone practice

For **Last Light** only, one computer with [Node.js](https://nodejs.org/) 24 or newer can host both browsers. No Docker, local model, accounts or campaign files are involved.

1. Open **Start Rooms.cmd** on Windows or run `node rooms150.mjs` on macOS or Linux. Choose the number beside your home Wi-Fi or Ethernet connection. Keep the window open.
2. On the first phone, open the printed address and choose **Create private room**. Send the invitation to one friend on the same trusted network. If copying is unavailable, select the private link and copy it manually.
3. On the second phone, open the link and choose **Join as Finch**. The first person to join claims the seat. A preview won’t claim it. **Replace link** cancels the old invitation. Invitations work once and expire in 15 minutes.
4. Each of you should stay in the original browser tab. You can reload to reconnect. If you lose a seat, start a new room. To finish early, the host opens **Room → Close room for both**. Rooms expire after two hours. Closing the host window clears every room.

This mode uses plain HTTP. Only run it on a trusted private network. Anyone who can reach the host can create a room, and anyone with an unused link can take its guest seat. Keep links private and never forward a port. If a phone can't connect, check that both devices are on the same network and that guest isolation isn't blocking access.

## Narration and character voices

**Last Light** uses a written story. Choose **Listen** during the plan, result, yard or ending. In the browser you can tap the speed before you start, or toggle **Ambience** during playback. Handing off the phone, changing scenes or hiding the tab stops the reading. The public track skips field notes, promises, tips and votes. Speech uses English voices the browser identifies as local. If none appear, enable an English voice on your device and reopen the page. You can always play silently.

**Full game** · Open **Scene** to listen to a particular scene. Pause and resume repeat the current line. In **Data → Radio → Voice & ambience**, pick your narrator, speed and expressive delivery. Open **Character voices** to assign a specific voice per speaker on this device. Automatic voices depend on installed voices and speaker attribution. Background sound is optional. For shared starts, turn on **Read new scenes and dialogue** and **Start together on both phones** on each device. Timing varies between devices. In **Journal → Private**, use headphones before tapping **Read clue aloud**. A clue plays only on the device where you tapped.

## My story

Open **Scene → My story** in a saved campaign. Look for a choice or a clue from an earlier scene. Each player can select **Keep in play** on one moment for their current character. **Remove focus** clears it. This works between turns and leaves your planned action and party objective alone.

The local GM can pick up on an unusual tactic, bring back a physical detail or let an old decision affect the way someone answers. Try offering a repair in exchange for safe passage. If the other side wants something different, they can name a counteroffer. An offer alone transfers nothing.

Dustwave checks public scene text for concrete details. A meaningful return can pair a past passage with a later one, even after a session closes. It checks the words in the finished scene before showing a new connection. A reference to a familiar face alone is not enough. Corrections and character changes can remove a moment from this view. A focus is a suggestion and never guarantees a scene, a reward or a reunion.

Matching uses wording, character names and location, so it can miss a paraphrase or misread a connection. Correct the source scene from the GM desk if the record is wrong. The model still determines the actual prose. **Last Light** has its own written consequences and starts fresh on replay.

## Story preferences

In a saved campaign, open **Scene → Story preferences** between turns. Choose **More** or **Less** for a theme, or keep **Auto**. Pick an open story to revisit without changing the party objective. The local GM receives a short description of the group’s interests. It can adapt dialogue and hooks while the game still enforces rolls, combat and outcomes. Opposite explicit requests balance out. A stated preference beats an inferred one. Each player’s suggested actions can be sorted differently. Written practice and guided scenes keep their scripted outcomes.

**Learn from my moves** starts off. It looks for words in your own completed campaign actions, including exact mentions of open quest titles. Two matches in the last ten eligible moves suggest an interest. This is a small rules-based memory. It can misread context. It never trains the model. No learning happens from an unsent draft, pending roll, another player's move, private journal or test game.

The profile stores only settings, theme tags, log numbers and public quest IDs with that campaign and seat. The normal campaign log is unchanged. Your partner cannot see your settings in their player view. The host has access to saved data, including backups. Turning learning off and saving clears the learned history. **How it works → Clear my preferences & history** also removes manual choices from the current save.

## Updating from an earlier beta

This beta uses the same Docker project, volume and ports as 14.0, 14.1, 14.3, 14.5, 15.0, 15.2 and 15.4. Finish any active roll or reply, then back up the table under **Tables → Host tools → Back up table**. Stop the previous beta and keep its Docker volume. Extract 16.0 into a fresh folder and use the same connection mode. On a manual install, reuse your previous Compose project name and private phone address. Confirm the header says v16.0. Practice resets on restart.

## The first ten minutes

1. Extract this whole folder. Install and start Docker with Linux containers and Compose v2. Keep the computer awake while playing. The first build downloads dependencies. You can read **START HERE.html** before Docker is ready.
2. **On Windows**, double-click **Start Dustwave.cmd**. Choose 1 to try it on this computer or 2 for phones on trusted Wi-Fi. With 2, enter the computer’s Wi-Fi or Ethernet IPv4 address from the list. Choose the same mode next time. **On other systems**, follow the commands below.
3. Open [the host table](http://127.0.0.1:14788/) on the computer. Choose two different nicknames. The host is Player 1. Choose **Set up AI later** for the quickest start.
4. Choose **First session → Connect two phones** if using Wi-Fi. The host displays a separate address for players. Choose **Create Player 2 link** for a one-use invitation valid for 15 minutes. Send it privately. Player 1 can use the computer or the displayed table address. Approve the matching device labels on the host. Both phones can still choose a player manually via the table address. A single browser remembers one player. Use the host and a second player’s phone, or use two phones.
5. On both devices, select **First session → Practice together**. Pick a background for Rowan or Finch. Read your private clue and promise. **Send radio tip** shares only the short message under the button. Exchange both tips before locking moves to open another route. The lead rolls once. Confirm the role swap at the clinic, where one earned action point buys a third die. Each player votes on the delivery. If you disagree, discuss it and change a vote. Once you agree, Finch calls for help. Rowan gets the first turn to defend the mast. Aim for a low roll and check the combat report to see how ammunition, damage and armor worked. A lost fight still leads to a complete ending. No second player yet? Choose **Practice on my own**.
6. Open **Game** to start Dead Air. Without a model, tap any story choice or try **Plan together** at the gate. Propose a move and have the other player accept or decline it. On a paired skill test the proposer rolls and a matching support die is added automatically if the lead scores. With AI connected, each player plans a separate action and taps Ready. The GM responds when both are ready.
7. Open your name on the phone or **Tables** on the computer to revisit First session and **Give feedback**. If setup fails, use the feedback form in **START HERE.html**. The optional JSON stays on your device. Use the [feedback form on GitHub](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml) for a written summary. Never attach your JSON, backups or screenshots. No telemetry or automatic uploads. Keep names, keys, addresses, journals, backups and screenshots private.

## Docker commands

From the folder containing compose.yaml, run `docker compose up -d --build --wait` for computer-only play. Open http://127.0.0.1:14788/ on this computer.

For phones on a private LAN, put `DUSTWAVE_PHONE_IP=192.168.1.40` in a text file named `.env` next to compose.yaml. Replace the example with your computer’s own private LAN IPv4 address. Run `docker compose -f compose.yaml -f compose.phones.yaml up -d --build --wait`. Use this command for later starts in phone mode. Use **Phones** on the host to enable the player listener. LAN traffic on port 14789 is plain HTTP. Keep the admin port 14788 on loopback. Never forward either port to the internet.

**Stopping** · Wait for the current reply, then use **Stop Dustwave.cmd** or run `docker compose stop`. Both devices disconnect. Your games stay in the Docker volume for project `dustwave-friends-140`. Only the practice round and automated test results reset on restart. Removing the volume deletes your saves. Leave the existing volume in place for updates. Use **Phones → Stop sharing** to revoke approved phones before changing networks.

## When something gets in the way

- **Host unavailable** · Check that Docker is running in Linux container mode. Run `docker compose ps` and wait for healthy. If a port is already occupied, stop this beta on the other installation first. Never point it at another application’s data volume.
- **Phone cannot join** · Use the same private Wi-Fi as the computer. Use the player address from Phones. A loopback address on your phone points to your phone. If you joined the wrong seat, sign out or revoke the device on the host. Try the host and one phone if the network isolates Wi-Fi clients.
- **Stuck waiting** · Check that you’re using different players at the same table and both chose Practice together. In the campaign check who needs to roll. Do not repeat actions if the game says a turn is saved.
- **Game checks** · Open **Tables → First session → Check player setups** and choose **Check four player setups**. The test uses disposable characters with both leads and no AI calls. A live move can stop the test. From the host folder you can also run `docker compose exec dustwave node check-pairs.mjs`.
- **Optional local GM** · Click **Guided** in the host header to connect. Enter a trusted OpenAI-compatible local model server ending in /v1. For a server on the host computer try http://host.docker.internal:11434/v1. It needs to support /models and /chat/completions. Connect only to a server you trust with game text. Keys saved for reconnect are readable by the administrator of this Docker volume. Disconnect clears the saved connection.
- **Add your own files** · In **Tables → Host tools → Library**, import only material you have permission to use. Rulebooks are searchable by everyone at this table. Text PDFs up to 16 MB, UTF-8 text, Markdown and JSON are supported. Scanned pages need OCR. Use Add adventure to download an example for a custom game. Private GM scene notes guide the local model. Adventures require a connected GM. The host confirms an objective on the Map after play.
- **Backups** · **Host tools → Back up table** downloads an unencrypted file including private notes, campaign saves, restore points and imports. Keep it private. **Restore a copy** accepts a trusted backup from this edition and creates a separate table with fresh approvals. Imported files from other installations or personal campaign builds may be incompatible.

This public beta includes an original guided story and a three-scene practice adventure. It excludes commercial adventure books, book indexes, private saves and access credentials. Use device keyboard dictation for voice input.
