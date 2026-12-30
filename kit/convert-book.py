"""Offline conversion of player-safe text PDF pages. Use the picker or the CLI."""
import argparse
import json
from pathlib import Path
import pypdfium2 as pdf


def convert(source, title, start=1, end=None, output=None):
    title = title.strip()
    if not 1 <= len(title) <= 60:
        raise ValueError("Enter a book title between 1 and 60 characters.")
    pages = []
    with pdf.PdfDocument(str(source)) as book:
        last = end if end is not None else len(book)
        if not 1 <= start <= last <= min(len(book), 2000):
            raise ValueError("Choose a valid page range, up to PDF page 2000.")
        for index in range(last):
            if index + 1 < start:
                pages.append("")
                continue
            page = book[index]
            text = page.get_textpage()
            pages.append(" ".join(text.get_text_bounded().split()))
            text.close()
            page.close()
    if not any(pages):
        raise ValueError("No text found. Run OCR first.")
    if sum(map(len, pages)) > 3500000:
        raise ValueError("Choose a smaller range of pages.")
    out = output or source.with_suffix(".dustwave.json")
    with out.open("x", encoding="utf8") as f:
        json.dump({"title": title, "pages": pages}, f, ensure_ascii=False)
    return f"Converted {sum(bool(page) for page in pages)} pages to {out}"


def picker():
    import tkinter as tk
    from tkinter import filedialog, simpledialog, messagebox
    root = tk.Tk()
    root.withdraw()
    name = "Dustwave · Rulebook converter"
    try:
        choice = filedialog.askopenfilename(title="Choose a player rulebook", filetypes=[("PDF", "*.pdf")])
        if not choice:
            return
        source = Path(choice)
        with pdf.PdfDocument(str(source)) as book:
            count = min(2000, len(book))
        title = simpledialog.askstring(name, "Title shown to both players", initialvalue=source.stem[:60])
        if title is None:
            return
        start = simpledialog.askinteger(name, "First player-safe PDF page (cover counts as 1)", initialvalue=1, minvalue=1, maxvalue=count)
        if start is None:
            return
        end = simpledialog.askinteger(name, "Last player-safe PDF page (up to %d)" % count, minvalue=start, maxvalue=count)
        if end is None:
            return
        if not messagebox.askokcancel(name, "Both players can search these pages after import.\n\n%s · PDF pages %d–%d\n\nCheck that this range contains no private GM notes." % (title, start, end)):
            return
        dest = filedialog.asksaveasfilename(title="Save a new import file", initialfile=source.stem+".dustwave.json", defaultextension=".json", filetypes=[("Dustwave book", "*.json")], confirmoverwrite=False)
        if not dest:
            return
        if Path(dest).suffix.lower() != ".json":
            raise ValueError("Choose a filename ending in .json.")
        info = convert(source, title, start, end, Path(dest))
        messagebox.showinfo(name, info+"\n\nChoose Tables → Host tools → Library → Add rulebook and select the JSON file.")
    except FileExistsError:
        messagebox.showerror(name, "That file already exists. Choose a new filename. Nothing was overwritten.")
    except Exception as error:
        messagebox.showerror(name, str(error))
    finally:
        root.destroy()


if __name__ == "__main__":
    import sys
    if len(sys.argv) == 1:
        picker()
    else:
        parser = argparse.ArgumentParser()
        parser.add_argument("pdf", type=Path)
        parser.add_argument("title")
        parser.add_argument("--start", type=int, default=1)
        parser.add_argument("--end", type=int)
        parser.add_argument("--output", type=Path)
        args = parser.parse_args()
        try:
            print(convert(args.pdf, args.title, args.start, args.end, args.output))
        except (ValueError, OSError) as error:
            parser.error(str(error))
