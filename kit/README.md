# Dustwave 14.0 · Friends and family

A private two-player tabletop beta for one household. This copy has its own server and saves. It never connects to the inviter’s table. No sign-up, rulebook files or AI subscription are needed for practice and the guided story.

## The first ten minutes

1. Extract this whole folder. Install and start Docker with Linux containers and Compose v2. Keep the computer awake while playing. The first build downloads dependencies. You can read **START HERE.html** before Docker is ready.
2. **On Windows**, double-click **Start Dustwave.cmd**. Choose 1 to try it on this computer or 2 for phones on trusted Wi-Fi. With 2, enter the computer’s Wi-Fi or Ethernet IPv4 address from the list. Choose the same mode next time. **On other systems**, follow the commands below.
3. Open [the host table](http://127.0.0.1:14788/) on the computer. Choose two different nicknames. The host is Player 1. Choose **Set up AI later** for the quickest start.
4. Choose **First session → Connect two phones** if using Wi-Fi. The host displays a separate address for players. Open that exact address on each phone, choose different player numbers, then approve each matching device label on the host. A single browser remembers one player. Use the host and a second player’s phone, or use two phones.
5. On both devices, select **First session → Practice together**. Each person has a private clue. Talk to each other and pick your actions. The lead rolls once, then both players confirm before swapping roles for another round. No second player yet? Choose **Practice on my own**.
6. Open **Game** to start Dead Air. Without a model, discuss a story choice and have one player tap it. Try answering the phone at the gate. With AI connected, each player plans a separate action and taps Ready. The GM responds when both are ready.
7. Open your name on the phone or **Tables** on the computer to revisit First session and **Give feedback**. If setup fails, use the feedback form in **START HERE.html**. Review and download the JSON, then send just that file to whoever invited you if you wish. No telemetry or automatic uploads. Keep names, keys, addresses, journals, backups and screenshots private.

## Docker commands

From the folder containing compose.yaml, run `docker compose up -d --build --wait` for computer-only play. Open http://127.0.0.1:14788/ on this computer.

For phones on a private LAN, put `DUSTWAVE_PHONE_IP=192.168.1.40` in a text file named `.env` next to compose.yaml. Replace the example with your computer’s own private LAN IPv4 address. Run `docker compose -f compose.yaml -f compose.phones.yaml up -d --build --wait`. Use this command for later starts in phone mode. Use **Phones** on the host to enable the player listener. LAN traffic on port 14789 is plain HTTP. Keep the admin port 14788 on loopback. Never forward either port to the internet.

**Stopping** · Wait for the current reply, then use **Stop Dustwave.cmd** or run `docker compose stop`. Both devices disconnect. Your games stay in the Docker volume for project `dustwave-friends-140`. Only the practice round and automated test results reset on restart. Removing the volume deletes your saves. Leave the existing volume in place for updates. Use **Phones → Stop sharing** to revoke approved phones before changing networks.

## When something gets in the way

- **Host unavailable** · Check that Docker is running in Linux container mode. Run `docker compose ps` and wait for healthy. If a port is already occupied, stop this beta on the other installation first. Never point it at another application’s data volume.
- **Phone cannot join** · Use the same private Wi-Fi as the computer. Use the player address from Phones. A loopback address on your phone points to your phone. If you joined the wrong seat, sign out or revoke the device on the host. Try the host and one phone if the network isolates Wi-Fi clients.
- **Stuck waiting** · Check that you’re using different players at the same table and both chose Practice together. In the campaign check who needs to roll. Do not repeat actions if the game says a turn is saved.
- **Game checks** · Open **Tables → First session → Check player setups** and choose **Check four player setups**. The test uses disposable characters with both leads and no AI calls. A live move can stop the test. From the host folder you can also run `docker compose exec dustwave node check-pairs.mjs`.
- **Optional local GM** · Use **Qwen** on the host. Enter a trusted OpenAI-compatible local model server ending in /v1. For a server on the host computer try http://host.docker.internal:11434/v1. It needs to support /models and /chat/completions. Connect only to a server you trust with game text. Keys saved for reconnect are readable by the administrator of this Docker volume. Disconnect clears the saved connection.
- **Add your own files** · In **Tables → Host tools → Library**, import only material you have permission to use. Rulebooks are searchable by everyone at this table. Text PDFs up to 16 MB, UTF-8 text, Markdown and JSON are supported. Scanned pages need OCR. Use Add adventure to download an example for a custom game. Private GM scene notes guide the local model. Adventures require a connected GM. The host confirms an objective on the Map after play.
- **Backups** · **Host tools → Back up table** downloads an unencrypted file including private notes, campaign saves, restore points and imports. Keep it private. **Restore a copy** accepts a trusted backup from this edition and creates a separate table with fresh approvals. Imported files from other installations or personal campaign builds may be incompatible.

This is a private test build. It includes an original guided story and a short practice scene. It excludes commercial adventure books, book indexes, private saves and access credentials. Use device keyboard dictation for voice input.
