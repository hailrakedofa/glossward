# Glossward

**See exactly what an ERC-1155 item says in each language.** Glossward is a single offline HTML file for people editing multilingual collectible, museum or game-item metadata. Compare a base JSON with local language overlays, fix one field at a time, and hand the files back to a publisher.

![Glossward’s proof desk: a French description falls back to the English base, Spanish keeps an identical title, and no German file has been supplied.](docs/desk.webp)

## Open the example

1. Save [Glossward.html](Glossward.html) to your computer (on GitHub, use **Download raw file**). Open it in a modern browser. No installation, server, RPC endpoint or account.
2. The fictional **Cirrus No. 7** kite opens with four declared target languages. Of **8** name/description slots, **4** contain distinct text. Spanish has an identical title, French is missing its description, and the two German slots have **no local file**. That last case is unknown, not proof that translations do not exist.
3. Select **French → Description**. Enter your French text and choose **Save text**. Select **Spanish → Name → Keep as written** if the proper name should stay the same. Now **5** strings differ, **1** is intentionally identical and just **2** slots remain to inspect.
4. Download **Proof pack (.zip)**. It includes the base JSON, the local French/Spanish/Japanese overlays, a URI map, and a machine-readable review. It does **not** invent a German document. Compare the [untouched demonstration pack](examples/cirrus-proof.zip), [base metadata](examples/base.json), or [example review JSON](examples/review.json).

## Bring your own files

Choose **Open files → Base metadata**, select a JSON file or paste it, review the replacement, then apply it. Next choose **Open files → Locale JSON**, pick the declared language explicitly and add that language’s file. The filename is not used to guess the locale. Replacing a base starts a fresh desk; a locale import replaces only that locale. Both require confirmation. **Undo last change** is available for the most recent committed action in this session.

The base needs a non-blank top-level `name` or `description` and a `localization` object:

```json
{
  "name": "Cirrus No. 7",
  "description": "A night kite.",
  "localization": {
    "default": "en",
    "locales": ["en", "fr", "es"],
    "uri": "./folios/{locale}/cirrus-07.json"
  }
}
```

This follows the optional metadata overlay described in the [ERC-1155 localization section](https://eips.ethereum.org/EIPS/eip-1155#localization). The URI preview substitutes the **declared spelling** of the locale; it does not fetch the file, inspect a remote collection, or fill any remaining `{id}`. A template without `{locale}` is shown with a warning. Default text comes from the base file, so the default locale does not require a second copy of itself.

## Read the ledger

| Label | Evidence on the desk |
| --- | --- |
| Distinct text | A non-blank local string differs from the original. This does not verify its meaning. |
| Same as base | Strings match exactly. A proper noun might legitimately be identical. |
| Kept as written | The editor marked that exact match intentional; no extra key is written to the metadata. |
| Base only | A supplied locale file does not contain this field. The proof shows the base for comparison. |
| Blank text / Not text | A key exists, but its value is blank or not a string. It is not silently treated as a valid translation. |
| No local file | No overlay was loaded for this declared locale. Nothing is inferred about its availability online. |

Choose **Use base text** to remove a local field rather than write an empty string. To unassign an incorrectly mapped file, open the locale import panel, choose its language, then **Remove this locale file**. It does not delete a file from your computer.

## Export, resume, and limits

- **Export locale JSON:** the local overlay by itself, not a merged display. Edits to tracked text retain the original spelling of untouched values, including unknown fields, nested data and exact large-number literals. Top-level separators, layout, edited strings and a leading UTF-8 BOM need not be byte-identical after editing.
- **Proof pack (.zip):** uncompressed, ordinary ZIP with `base.json`, `locales/<tag>.json` for supplied files, `mapping.json`, `review.json` and a readme. The map names the intended URI paths; the package is an editorial handoff, not an automatic deployment.
- **Review notes / data:** plain text for a colleague or JSON for downstream review. **Save workspace** keeps original file text, edits and intentional-match decisions together. Uncommitted field edits are kept locally when browser storage permits. Save or discard them before exporting; **Review next edit** takes you back to them.
- Draft storage belongs to this browser and file location. Private mode, clearing storage or moving the HTML can remove access to it. Save a workspace file for a portable backup.
- One item per workspace; up to 32 target locales, 100 KB per metadata file and 2 MB per workspace. Only top-level text fields present in the base are reviewed. Nested properties, images and audio are not rendered or translated. This is not a general metadata validator or a prediction of how a particular marketplace will display an item.

[Phone view](docs/phone.webp) · [Rebuild and verify](docs/verification.md). All demo text and vector art are original. Runtime dependencies: none.
