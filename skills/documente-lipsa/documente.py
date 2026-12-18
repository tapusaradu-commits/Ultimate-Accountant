#!/usr/bin/env python3
"""documente-lipsa: ce documente lipsesc de la fiecare client si ciorne de email pentru ele.

Doar Python 3, fara instalari. Nu trimite nimic pe internet: citeste foldere
locale si scrie fisiere locale. Emailurile raman ciorne pana le trimite omul.

  python3 documente.py init     RADACINA                 # creeaza _cabinet/ cu sabloanele
  python3 documente.py foldere  RADACINA [--luna 2026-11] # un folder pe luna pentru fiecare client
  python3 documente.py status   RADACINA [--luna ...] [--azi 2026-12-05]
  python3 documente.py emailuri RADACINA [--luna ...] [--azi ...] [--client NUME]
  python3 documente.py trimis   RADACINA --client NUME [--luna ...]   # dupa ce omul a trimis emailul

RADACINA e folderul cu documentele clientilor: RADACINA/<dosar client>/<AAAA-LL>/...
Configurarea sta in RADACINA/_cabinet/: cabinet.ini, clienti.csv, manual.csv, istoric.csv.
"""
import argparse
import configparser
import csv
import datetime as dt
import os
import re
import sys
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from email.message import EmailMessage
from email.policy import default as email_policy

LUNI = ["ianuarie", "februarie", "martie", "aprilie", "mai", "iunie", "iulie",
        "august", "septembrie", "octombrie", "noiembrie", "decembrie"]

# cod -> (cum apare in email, cuvinte din numele fisierului care il recunosc)
TIPURI = {
    "FE": ("facturile emise", ["emise", "emisa", "emis", "vanzari", "vanzare", "fe", "iesire", "iesiri"]),
    "FP": ("facturile primite (de la furnizori)", ["primite", "primita", "furnizor", "furnizori", "achizitii",
                                                   "achizitie", "cumparari", "fp", "intrare", "intrari"]),
    "EB": ("extrasele bancare", ["extras", "extrase", "banca", "bancar", "bt", "bcr", "brd", "ing", "raiffeisen",
                                 "cec", "unicredit", "revolut", "otp", "libra", "garanti", "alpha"]),
    "PO": ("pontajele angajaților", ["pontaj", "pontaje", "prezenta", "condica"]),
    "BZ": ("rapoartele Z de la casa de marcat", ["z", "rz", "amef", "casa"]),
    "DV": ("deconturile și bonurile", ["decont", "deconturi", "bon", "bonuri", "chitanta", "chitante",
                                      "deplasare", "avans"]),
    "CT": ("contractele noi sau actele adiționale", ["contract", "contracte", "aditional", "aditionale"]),
}
IGNORA = {"thumbs.db", "desktop.ini", ".ds_store"}

CABINET_INI = """[cabinet]
; Numele cabinetului si cine semneaza emailurile
nume = Cabinet Exemplu SRL
expeditor = Maria Popescu
email = contact@cabinet-exemplu.ro
telefon = 0700 000 000
; Ziua din luna urmatoare pana la care vreti documentele (termenul intern al cabinetului)
termen_zi = 10
; Unde trimite clientul documentele. Lasati gol pentru "raspuns la acest email".
incarcare =
"""

CLIENTI_CSV = """client;cui;dosar;contact;email;documente;termen_zi
Exemplu Construct SRL;RO12345678;Exemplu Construct;Ion Ionescu;ion@exemplu-construct.ro;FE FP EB PO;
Florarie Demo SRL;23456789;Florarie Demo;Ana Marin;ana@florarie-demo.ro;FE FP EB BZ;8
"""

MANUAL_CSV = """client;luna;cod;stare;fisier;nota
"""


# ---------- utilitare ----------

def fara_diacritice(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))


def tokeni(nume):
    stem = os.path.splitext(nume)[0]
    return set(re.findall(r"[a-z]+|[0-9]+", fara_diacritice(stem).lower()))


def cifre(s):
    return re.sub(r"\D", "", s or "")


def citeste_csv(cale):
    if not os.path.exists(cale):
        return []
    with open(cale, encoding="utf-8-sig", newline="") as f:
        text = f.read()
    prima = text.splitlines()[0] if text.strip() else ""
    delim = ";" if prima.count(";") >= prima.count(",") else ","
    rows = []
    for r in csv.DictReader(text.splitlines(), delimiter=delim):
        rows.append({(k or "").strip().lower(): (v or "").strip() for k, v in r.items()})
    return rows


def scrie_csv(cale, header, rows, adauga=False):
    nou = not os.path.exists(cale) or not adauga
    os.makedirs(os.path.dirname(cale), exist_ok=True)
    # utf-8 cu BOM si ";" ca sa se deschida corect in Excel cu setari romanesti
    with open(cale, "a" if adauga else "w", encoding="utf-8-sig" if nou else "utf-8", newline="") as f:
        w = csv.writer(f, delimiter=";")
        if nou:
            w.writerow(header)
        w.writerows(rows)


def luna_implicita(azi):
    prima = azi.replace(day=1)
    return (prima - dt.timedelta(days=1)).strftime("%Y-%m")


def parse_luna(s):
    if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", s or ""):
        sys.exit(f"Luna trebuie scrisa AAAA-LL, de exemplu 2026-11 (am primit: {s!r})")
    a, l = map(int, s.split("-"))
    return a, l


def text_luna(luna):
    a, l = parse_luna(luna)
    return f"{LUNI[l - 1]} {a}"


def text_data(d):
    return f"{d.day} {LUNI[d.month - 1]} {d.year}"


def termen_pentru(luna, zi):
    a, l = parse_luna(luna)
    a, l = (a + 1, 1) if l == 12 else (a, l + 1)
    ultima = (dt.date(a + (l == 12), l % 12 + 1, 1) - dt.timedelta(days=1)).day
    return dt.date(a, l, min(max(int(zi), 1), ultima))


def coduri(text):
    gasite = [c.upper() for c in re.findall(r"[A-Za-z]{2}", text or "")]
    necunoscute = [c for c in gasite if c not in TIPURI]
    if necunoscute:
        print(f"  atentie: coduri necunoscute {', '.join(necunoscute)} (cunoscute: {', '.join(TIPURI)})")
    return [c for c in gasite if c in TIPURI]


# ---------- e-Factura (XML UBL de la SPV) ----------

def cui_furnizor_din_xml(data):
    try:
        root = ET.fromstring(data)
    except ET.ParseError:
        return None
    if root.tag.split("}")[-1] not in ("Invoice", "CreditNote"):
        return None
    for el in root.iter():
        if el.tag.split("}")[-1] == "AccountingSupplierParty":
            for sub in el.iter():
                if sub.tag.split("}")[-1] == "CompanyID" and cifre(sub.text):
                    return cifre(sub.text)
    return None


def cui_furnizor(cale):
    nume = os.path.basename(cale).lower()
    try:
        if nume.endswith(".xml"):
            with open(cale, "rb") as f:
                return cui_furnizor_din_xml(f.read())
        if nume.endswith(".zip"):
            with zipfile.ZipFile(cale) as z:
                for n in z.namelist():
                    if n.lower().endswith(".xml") and not os.path.basename(n).lower().startswith("semnatura"):
                        cui = cui_furnizor_din_xml(z.read(n))
                        if cui:
                            return cui
    except (OSError, zipfile.BadZipFile):
        return None
    return None


def clasifica(cale, cui_client):
    """Intoarce (cod sau None, motiv)."""
    nume = os.path.basename(cale)
    if nume.lower().endswith((".xml", ".zip")):
        cui = cui_furnizor(cale)
        if cui:
            if not cui_client:
                return None, "e-Factura, dar clientul nu are CUI in clienti.csv"
            return ("FE", "e-Factura emisa") if cui == cifre(cui_client) else ("FP", "e-Factura primita")
    t = tokeni(nume)
    potriviri = [cod for cod, (_, cuvinte) in TIPURI.items() if t & set(cuvinte)]
    if len(potriviri) == 1:
        return potriviri[0], "dupa nume"
    if len(potriviri) > 1:
        return None, "nume ambiguu: " + "/".join(potriviri)
    return None, "numele nu spune ce este"


# ---------- logica ----------

def incarca(radacina):
    cab_dir = os.path.join(radacina, "_cabinet")
    ini = os.path.join(cab_dir, "cabinet.ini")
    if not os.path.exists(ini):
        sys.exit(f"Nu gasesc {ini}. Rulati intai: python3 documente.py init {radacina}")
    cp = configparser.ConfigParser()
    cp.read(ini, encoding="utf-8-sig")
    cab = dict(cp["cabinet"]) if "cabinet" in cp else {}
    clienti = [c for c in citeste_csv(os.path.join(cab_dir, "clienti.csv")) if c.get("client")]
    for c in clienti:
        c["dosar"] = c.get("dosar") or c["client"]
    manual = citeste_csv(os.path.join(cab_dir, "manual.csv"))
    istoric = citeste_csv(os.path.join(cab_dir, "istoric.csv"))
    return cab_dir, cab, clienti, manual, istoric


def verifica_client(radacina, cab, client, luna, manual, azi):
    asteptate = coduri(client.get("documente"))
    zi = client.get("termen_zi") or cab.get("termen_zi") or "10"
    termen = termen_pentru(luna, zi)
    folder = os.path.join(radacina, client["dosar"], luna)
    man = [m for m in manual if m.get("client", "").lower() == client["client"].lower() and m.get("luna") == luna]
    fis_manual = {m.get("fisier", "").lower(): m.get("cod", "").upper() for m in man if m.get("fisier")}
    nu_are = {m.get("cod", "").upper() for m in man if m.get("stare", "").lower().replace(" ", "_") == "nu_are"}
    primit_manual = {m.get("cod", "").upper() for m in man
                     if m.get("stare", "").lower() == "primit" and not m.get("fisier")}

    gasite = {c: [] for c in TIPURI}
    neclasificate = []
    if os.path.isdir(folder):
        for dirpath, _, files in os.walk(folder):
            for n in sorted(files):
                if n.startswith((".", "~$")) or n.lower() in IGNORA or n.lower().startswith("semnatura"):
                    continue
                cale = os.path.join(dirpath, n)
                rel = os.path.relpath(cale, folder)
                cod = fis_manual.get(n.lower()) or fis_manual.get(rel.lower())
                motiv = "manual.csv"
                if not cod:
                    cod, motiv = clasifica(cale, client.get("cui"))
                if cod in gasite:
                    gasite[cod].append(rel)
                else:
                    neclasificate.append((rel, motiv))

    stare = {}
    for c in asteptate:
        if c in nu_are:
            stare[c] = "nu are"
        elif gasite[c] or c in primit_manual:
            stare[c] = f"primit ({len(gasite[c])})" if gasite[c] else "primit"
        else:
            stare[c] = "LIPSA"
    return {
        "client": client, "luna": luna, "termen": termen, "zile": (termen - azi).days,
        "folder": folder, "exista_folder": os.path.isdir(folder), "asteptate": asteptate,
        "stare": stare, "lipsa": [c for c in asteptate if stare[c] == "LIPSA"],
        "gasite": gasite, "neclasificate": neclasificate,
    }


def toate(radacina, args):
    azi = dt.date.fromisoformat(args.azi) if args.azi else dt.date.today()
    luna = args.luna or luna_implicita(azi)
    parse_luna(luna)
    cab_dir, cab, clienti, manual, istoric = incarca(radacina)
    if args.client:
        clienti = [c for c in clienti if args.client.lower() in c["client"].lower()]
        if not clienti:
            sys.exit(f"Niciun client nu contine {args.client!r} in nume.")
    rez = [verifica_client(radacina, cab, c, luna, manual, azi) for c in clienti]
    return azi, luna, cab_dir, cab, rez, istoric


# ---------- comenzi ----------

def cmd_init(args):
    cab_dir = os.path.join(args.radacina, "_cabinet")
    os.makedirs(cab_dir, exist_ok=True)
    for nume, continut in [("cabinet.ini", CABINET_INI), ("clienti.csv", CLIENTI_CSV), ("manual.csv", MANUAL_CSV)]:
        cale = os.path.join(cab_dir, nume)
        if os.path.exists(cale):
            print(f"exista deja, nu il schimb: {cale}")
            continue
        with open(cale, "w", encoding="utf-8-sig", newline="") as f:
            f.write(continut)
        print(f"creat: {cale}")
    print("Coduri de documente: " + ", ".join(f"{c} = {d}" for c, (d, _) in TIPURI.items()))


def cmd_foldere(args):
    azi = dt.date.fromisoformat(args.azi) if args.azi else dt.date.today()
    luna = args.luna or luna_implicita(azi)
    parse_luna(luna)
    _, _, clienti, _, _ = incarca(args.radacina)
    for c in clienti:
        p = os.path.join(args.radacina, c["dosar"], luna)
        existed = os.path.isdir(p)
        os.makedirs(p, exist_ok=True)
        print(("exista: " if existed else "creat:  ") + p)


def cmd_status(args):
    azi, luna, cab_dir, cab, rez, _ = toate(args.radacina, args)
    print(f"Documente pentru {text_luna(luna)} (azi: {azi.isoformat()})\n")
    rows = []
    for r in rez:
        c = r["client"]
        if not r["asteptate"]:
            print(f"- {c['client']}: nu are coduri de documente in clienti.csv (coloana documente)")
            continue
        zile = r["zile"]
        cand = f"termen {r['termen'].isoformat()}, " + (f"{zile} zile ramase" if zile >= 0 else f"DEPASIT cu {-zile} zile")
        if not r["lipsa"]:
            print(f"OK   {c['client']}: complet ({cand})")
        else:
            print(f"LIPSA {c['client']}: " + ", ".join(TIPURI[x][0] for x in r["lipsa"]) + f" ({cand})")
        if not r["exista_folder"]:
            print(f"     folderul nu exista: {r['folder']}")
        for rel, motiv in r["neclasificate"]:
            print(f"     neclasificat: {rel} ({motiv})")
        rows.append([c["client"], luna, r["termen"].isoformat(), zile]
                    + [r["stare"].get(x, "-") for x in TIPURI]
                    + [", ".join(r["lipsa"]), len(r["neclasificate"])])
    cale = os.path.join(cab_dir, "rapoarte", f"status-{luna}.csv")
    scrie_csv(cale, ["client", "luna", "termen", "zile_ramase"] + list(TIPURI) + ["lipsa", "neclasificate"], rows)
    complet = sum(1 for r in rez if r["asteptate"] and not r["lipsa"])
    print(f"\n{complet} din {len(rows)} clienti au trimis tot. Tabelul: {cale}")


def nivel(zile):
    if zile < 0:
        return "depasit"
    if zile <= 5:
        return "reamintire"
    return "prima"


def corp_email(cab, r, trimise_deja):
    c = r["client"]
    luna_t = text_luna(r["luna"])
    termen_t = text_data(r["termen"])
    niv = nivel(r["zile"])
    salut = f"Bună ziua, {c['contact']}," if c.get("contact") else "Bună ziua,"
    if niv == "depasit":
        subiect = f"Urgent: documente lipsă pentru {luna_t}"
        intro = (f"Termenul de {termen_t} a trecut și încă nu avem toate documentele pentru {luna_t}. "
                 "Fără ele riscăm să nu putem depune declarațiile la timp.")
    elif niv == "reamintire" or trimise_deja:
        subiect = f"Reamintire: documentele pentru {luna_t} - termen {termen_t}"
        intro = (f"Revenim cu rugămintea privind documentele pentru {luna_t}."
                 if trimise_deja else f"Ne apropiem de termenul de {termen_t} pentru documentele din {luna_t}.")
    else:
        subiect = f"Documente pentru {luna_t} - {c['client']}"
        intro = f"Pregătim contabilitatea pe {luna_t} pentru {c['client']}."
    lipsa = "\n".join(f"  - {TIPURI[x][0]}" for x in r["lipsa"])
    primite = [TIPURI[x][0] for x in r["asteptate"] if r["stare"][x].startswith("primit")]
    unde = cab.get("incarcare", "").strip()
    cum = f"Le puteți încărca aici: {unde}" if unde else "Le puteți trimite ca răspuns la acest email"
    parti = [salut, "", intro, "", "Mai avem nevoie de:", lipsa, ""]
    if primite:
        parti += ["Am primit deja " + ", ".join(primite) + ". Vă mulțumim!", ""]
    parti += [f"{cum}, până pe {termen_t}." if niv != "depasit" else f"{cum}, cât mai curând posibil.",
              "Dacă luna aceasta nu ați avut documente într-una dintre categorii (de exemplu, nicio mișcare în cont), "
              "răspundeți doar cu „nu am” și o notăm.", "", "Cu stimă,"]
    parti += [x for x in [cab.get("expeditor"), cab.get("nume"), cab.get("telefon")] if x]
    return subiect, "\n".join(parti) + "\n", niv


def nume_fisier(s):
    s = re.sub(r"[^A-Za-z0-9 _-]+", "", fara_diacritice(s)).strip().replace(" ", "-")
    return s or "client"


def cmd_emailuri(args):
    azi, luna, cab_dir, cab, rez, istoric = toate(args.radacina, args)
    out = os.path.join(cab_dir, "ciorne", luna)
    facute = 0
    for r in rez:
        c = r["client"]
        if not r["lipsa"]:
            continue
        if not c.get("email"):
            print(f"- {c['client']}: lipsesc documente, dar nu are email in clienti.csv")
            continue
        trimise = sum(1 for h in istoric if h.get("client", "").lower() == c["client"].lower()
                      and h.get("luna") == luna and h.get("stare") == "trimis")
        subiect, corp, niv = corp_email(cab, r, trimise)
        msg = EmailMessage(policy=email_policy)
        msg["To"] = c["email"]
        if cab.get("email"):
            msg["From"] = f"{cab.get('expeditor', '')} <{cab['email']}>".strip()
        msg["Subject"] = subiect
        msg["X-Unsent"] = "1"  # Outlook deschide fisierul ca ciorna gata de trimis
        msg.set_content(corp)
        os.makedirs(out, exist_ok=True)
        cale = os.path.join(out, nume_fisier(c["client"]) + ".eml")
        with open(cale, "wb") as f:
            f.write(msg.as_bytes())
        facute += 1
        print(f"=== {c['client']} <{c['email']}> [{niv}]\nSubiect: {subiect}\n\n{corp}\nfisier: {cale}\n")
    print(f"{facute} ciorne in {out}. Nimic nu a fost trimis.")


def cmd_trimis(args):
    azi, luna, cab_dir, _, rez, _ = toate(args.radacina, args)
    rows = [[azi.isoformat(), r["client"]["client"], luna, nivel(r["zile"]), "trimis"] for r in rez]
    scrie_csv(os.path.join(cab_dir, "istoric.csv"), ["data", "client", "luna", "nivel", "stare"], rows, adauga=True)
    for row in rows:
        print(f"notat: emailul catre {row[1]} pentru {row[2]} a fost trimis pe {row[0]}")


def main():
    p = argparse.ArgumentParser(description="Ce documente lipsesc de la clienti, si ciorne de email pentru ele.")
    sub = p.add_subparsers(dest="cmd", required=True)
    for nume, fn in [("init", cmd_init), ("foldere", cmd_foldere), ("status", cmd_status),
                     ("emailuri", cmd_emailuri), ("trimis", cmd_trimis)]:
        s = sub.add_parser(nume)
        s.add_argument("radacina")
        if nume != "init":
            s.add_argument("--luna", help="AAAA-LL; implicit luna trecuta")
            s.add_argument("--azi", help="AAAA-LL-ZZ; implicit data de azi")
            s.add_argument("--client", help="doar clientii care contin acest text in nume",
                           required=(nume == "trimis"))
        s.set_defaults(fn=fn)
    args = p.parse_args()
    args.radacina = os.path.abspath(os.path.expanduser(args.radacina))
    args.fn(args)


if __name__ == "__main__":
    main()
