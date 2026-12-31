# Testing Dustwave 16.0

Try the [eight-minute browser story](https://byte-vesper.github.io/Dustwave/) first. Verify that the handoff covers the previous clue, that Player 2 leads the second scene and that refreshing starts over. The same game runs offline from **PLAY NOW.html**. Use the Docker kit to try independent screens and a saved campaign.

## Try a callback

- In Last Light, rescue the rider at the bridge. Share both tips again at Nightjar and look for the third approach. Compare spending the favor there with keeping it for the yard. Try leaving the rider behind. Check which calls are available at the mast.
- At a test table with a local GM, try bluffing, making a counteroffer or using an object in an unexpected way. Check that the GM responds to the method and waits for any required roll.
- Open **Scene → My story** and choose **Keep in play**. Close the session, reload and revisit an earlier subject. Compare any linked passages against the original rounds. Confirm the other character has their own focus.
- Run `node tools/check-continuity.mjs` for scripted turns and save restoration. Use `node tools/check-light.mjs` for the deterministic short, including the alternate clinic approach.

## Try the narration

- Try **Listen** in the first scene. Pause, resume and hand off the phone. Check that the other player hears no field note. On separate phones, confirm starting speech on one device leaves the other silent.
- In **Voice & ambience**, preview a speaker, reopen settings and check the assignment. Try a device without installed voices. Reading can be unavailable without blocking play.
- In **Scene → Story preferences**, enable learning for one player only. Ask two different questions across two completed turns. Inspect the count for dialogue, then set the other player's dialogue preference to Less. Verify that disabling learning clears the count. Check that favoring an open quest leaves the tracked objective alone.
- Run `node tools/check-story.mjs` to test local voice selection, cancellation, stale edits, inferred interests and anonymous directions with simulated speech and model responses.
- Take the quarry road twice. Help Nix once and protect the cooler once. Listen for a different caller. Compare the number of cases with the result.
- In the yard, compare the description with your attack, armor and return fire. Reload a Wi-Fi room to verify both players see the same result.
- With a connected GM, give each character a distinct name. Ask one person about the gate while your partner examines the chain. Check both actions have clear results without putting words in either player’s mouth. Try the same exchange after a disagreement with that contact.
- Run `node tools/check-narration.mjs` for deterministic tests using scripted model replies. Test real model prose separately to judge tone and pacing.

## Test private rooms

Follow [the Wi-Fi host instructions](../kit/README.md#private-two-phone-practice). Open an invitation without joining. Replace it on the first phone and check that the old link fails. Use the new one. Reload after locking a plan. Both screens should see exactly the same dice. Try opposing votes, then agree and defend the mast. Play again together, then close the room. The original link should no longer work.

For a saved table, try **Phones → Create Player 2 link**. The second player should have a single seat choice, then see a device name. Confirm it on the host. Reopening the link in a third browser must not bypass approval.

## Play with a partner

<details>
<summary>Preview the two-phone game with sample players</summary>

<img alt="Opening First session" width="30%" src="welcome.png"> <img alt="Meeting Rowan and choosing a background" width="30%" src="choose.png"> <img alt="Taking the first turn in the yard" width="30%" src="result.png">

</details>

Use the [ready-to-run beta](https://github.com/Byte-Vesper/Dustwave/releases/download/v16.0.0-beta.1/Dustwave-Beta-16.0.zip) or open the [kit](../kit/) folder after cloning this repository. Start with [the host guide](../kit/README.md). Use a spare table and fictional names when writing reports.

| Try this | What to look for |
| --- | --- |
| Connect two players | Each person has the correct nickname and a separate device approval. |
| Pick a background | Each player can pick their own. Matching moves show a +2 target bonus. The practice characters stay separate from the campaign. |
| Play Last Light | Only your own clue and promise appear. Your partner sees your tip only after you send it. The joint plan appears after both moves lock. |
| Change a plan | You can withdraw before the second player locks in. |
| Roll and swap | Both players see the same dice and result. The lead switches after both agree. |
| Exchange tips | Both bridge tips reveal the ferry. Both clinic tips and two or more cases open a deal with the courier. |
| Vote for different destinations | The first vote stays hidden. After both votes, either player can change their own choice. The ending waits for agreement. |
| Call a friend | Who you rescue, whether you protect the register and where the medicine goes determine who can answer. Finch picks. Stacking crates is always available. |
| Defend the mast | Check both screens show the same ammo, HP, dice and turn. A miss spends ammo. A knocked-out gun cannot shoot back. |
| Finish the adventure | Each player can review the last volley and read the three updates at dawn. The delivery still stands if the mast falls. |
| Replay the trip | Try another route and check how the supplies, patrol, register and promises change. |
| Leave practice | The campaign inventory, journal and story are unchanged. |
| Answer the phone in Dead Air | The new scene appears for both players. Check Nell’s reaction in People after resolving the call. A successful Speech test lowers the broadcast difficulty from 2 to 1, even after a save and reload. |
| Plan together in Dead Air | Decline the first plan. Offer a new one and accept a skill test. Only the lead can roll. The support die counts only if the lead scores. |
| Stop and restart the same host | The same campaign returns. Practice starts fresh. |

Already stuck? [Tell us where you stopped](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml). For something reproducible, [open a bug report](https://github.com/Byte-Vesper/Dustwave/issues/new?template=bug.yml). Describe only the steps and behavior. Never upload a save, private feedback file, credential, screenshot, book or log.

## Run the checks locally

Use Node.js 24 or newer from the root of a clean checkout.

```sh
node tools/build-demo.mjs --check
node tools/build-rooms.mjs --check
node tools/check-rooms.mjs
node tools/check.mjs
```

This verifies the kit manifest, checks practice privacy, stale rolls and role changes, runs both leads through four synthetic pairs and tests the guided campaign. It needs no model, host, game data or package installation.

The checks compare 192,000 dice pools across six opening moves and four background pairings with the campaign rules. They also cover 1,712 completed paths, the blocked deliveries, four support options, combat, 20 guided pairings across both leads and Nell’s saved reactions. To exercise the interface, install Playwright with Chromium and WebKit outside the kit and run `node tools/check-demo.mjs` and `node tools/check-online.mjs`. The second test opens an isolated, temporary loopback room. The browser checks use isolated contexts and fixed dice.

After changing the preview scripts, art or shared practice rules, run `node tools/build-demo.mjs` to refresh the standalone page and offline file together. Run `node tools/build-rooms.mjs --kit` to rebuild the Wi-Fi host. The host and the Worker build share the same engine, room service and UI. For the Worker, pass an output filename instead of `--kit` and bind a D1 database as `DB` with the schema in `tools/rooms/0000_rooms.sql`. Rebuild the manifest only from reviewed kit paths.

For just the pair checks inside an already running **test** host, run `docker compose exec dustwave node check-pairs.mjs` from the kit directory. Avoid running a second installation against a volume that contains real games.

## Rebuild the download

From the repository root with Python 3.10 or later, run `python tools/package.py`. The script requires a clean kit directory. It checks every file against the manifest, rejects unexpected files and validates the generated ZIP. Compare its SHA-256 to the checksum on the [beta release](https://github.com/Byte-Vesper/Dustwave/releases/tag/v16.0.0-beta.1). Compression library versions may affect the ZIP digest. Individual file hashes are in [SHA256SUMS](../kit/SHA256SUMS).

The source archives that GitHub generates contain the repository, documentation and tests. The release ZIP contains just the installer and the runtime. Everything needed by Docker is in the kit directory.
