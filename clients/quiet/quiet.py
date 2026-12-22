#!/usr/bin/env python3
"""Ask Mare Liberum without telling it the question: python3 quiet.py "population of Nigeria"
Your task is hashed here. Only 3 of the 64 characters leave this machine; the answer is picked out here."""
import hashlib, os, re, sys, urllib.request
STOP = set("""a an the of for in on at by is are was be do does did how what which much many can could i me my we you your please tell show give get find look up current currently latest newest now today still it its there this that with and mean meaning live s t re right most recent recently one will would should has have had been say said high exactly about need want know count total annual year whats der die das den dem des ein eine einer eines einem einen von vom für im am bei ist sind wird wie welche welcher viele viel gibt es bitte zeig nenne mir aktuell aktuelle aktueller aktuellen neueste neuesten heute jetzt noch und hat haben bedeutet heißt hoch gerade eigentlich denn jahr le la les l un une du de d en et est sont quel quelle combien il y actuel actuelle dernière dernier compte à au aux el los las del son cuál cuántos cuántas hay tiene última último actual hoy""".split())
def key(task):
    words = {re.sub(rb"([a-z0-9]{4})s+$", rb"\1", w.strip(b".")) for w in re.findall(rb"[a-z0-9+#.\x80-\xff]+", re.sub("[¿¡«»“”„‘’…–—]", " ", task).encode().lower())}
    words = sorted(w for w in words if w and w.decode() not in STOP)
    return hashlib.sha256(b" ".join(words)).hexdigest()[:16] if words else None
def ask(task, sea=os.environ.get("MARE", "https://mareliberum.dev")):
    k = key(task)
    with urllib.request.urlopen(urllib.request.Request(f"{sea}/brain/quiet/{(k or '000')[:3]}", headers={"user-agent": "quiet/1"}), timeout=10) as r:
        return next((l.split("\t")[1:] for l in r.read().decode().splitlines() if k and l.startswith(k)), None)
if __name__ == "__main__":
    a = (key if os.environ.get("QUIET_KEY") else ask)(" ".join(sys.argv[1:]))
    print(a if isinstance(a, str) else "\t".join(a) if a else "not known here: search yourself"); sys.exit(0 if a else 1)
