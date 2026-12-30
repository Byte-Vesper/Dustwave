# Testing Dustwave 14.0

## Play with a partner

Use the [ready-to-run beta](https://github.com/Byte-Vesper/Dustwave/releases/download/v14.0.0-beta.1/Dustwave-Friends-14.0.zip) or open the [kit](../kit/) folder after cloning this repository. Start with [the host guide](../kit/README.md). Use a spare table and fictional names when writing reports.

| Try this | What to look for |
| --- | --- |
| Connect two players | Each person has the correct nickname and a separate device approval. |
| Play Last Light | Each player sees only their own clue and move until the team rolls. |
| Change a plan | You can withdraw before the second player locks in. |
| Roll and swap | Both players see the same dice and result. The lead switches after both agree. |
| Leave practice | The campaign inventory, journal and story are unchanged. |
| Answer the phone in Dead Air | The new scene appears for both players. |
| Stop and restart the same host | The same campaign returns. Practice starts fresh. |

Already stuck? [Tell us where you stopped](https://github.com/Byte-Vesper/Dustwave/issues/new?template=playtest.yml). For something reproducible, [open a bug report](https://github.com/Byte-Vesper/Dustwave/issues/new?template=bug.yml). Describe only the steps and behavior. Never upload a save, private feedback file, credential, screenshot, book or log.

## Run the checks locally

Use Node.js 24 or newer from the root of a clean checkout.

```sh
node tools/check.mjs
```

This verifies the kit manifest, checks practice privacy, stale rolls and role changes, runs both leads through four synthetic pairs and tests the guided campaign. It needs no model, host, game data or package installation.

For just the pair checks inside an already running **test** host, run `docker compose exec dustwave node check-pairs.mjs` from the kit directory. Avoid running a second installation against a volume that contains real games.

## Rebuild the download

From the repository root with Python 3.10 or later, run `python tools/package.py`. The script requires a clean kit directory. It checks every file against the manifest, rejects unexpected files and validates the generated ZIP. Compare its SHA-256 to the checksum on the [beta release](https://github.com/Byte-Vesper/Dustwave/releases/tag/v14.0.0-beta.1). Compression library versions may affect the ZIP digest. Individual file hashes are in [SHA256SUMS](../kit/SHA256SUMS).

The source archives that GitHub generates contain the repository, documentation and tests. The release ZIP contains just the installer and the runtime. Everything needed by Docker is in the kit directory.
