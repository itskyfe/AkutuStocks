from dotenv import load_dotenv
load_dotenv()

import json
from app.intent import predict_intent, THRESHOLD

print(f"Ambang aktif: {THRESHOLD}")

cases = json.load(open("tests_contoh_uji.json", encoding="utf8"))
ok = 0
for c in cases:
    intent, skor = predict_intent(c["text"])
    benar = intent == c["intent_diharapkan"]
    ok += benar
    print("OK " if benar else "XX ", c["intent_diharapkan"], "->", intent, round(skor, 3), "|", c["text"])
print(f"{ok}/{len(cases)} sesuai")