# AGENTS.md · Bu depoda çalışan her yapay zekâ ajanı için başlangıç

Bu depo "Signs in the Horizon" kanalının dikey video stüdyosudur (Remotion + Three.js + numpy ses). Hangi araç olursan ol (Claude, Codex, Cursor, Gemini, Copilot…) işe buradan başla. Burası yalnız yol gösterir; kuralların kendisi aşağıdaki dosyalardadır, burada tekrarlanmaz.

## Önce oku (bu sırayla)
1. [`CLAUDE.md`](CLAUDE.md): çalışma notları ve E015–E023 dersleri. Adı Claude'a özel görünse de **bütün ajanlar için geçerlidir**.
2. [`README.md`](README.md): kurulum, bölüm tablosu, render → ses → master → kontrol komutları.
3. [`docs/README.md`](docs/README.md): değişmez ilkeler, doküman dizini, eski ↔ yeni düzen eşlemesi.
4. Yeni bölümden önce: [`docs/13`](docs/13-hatalar-ve-dersler.md) ön kontrolü, [`docs/04`](docs/04-icerik-dogrulugu.md) (doğruluk, kırmızı çizgiler), [`docs/08`](docs/08-gorsel-dil.md) (görsel dil) ve en yakın örnek bölümün `episodes/` notu.

Çakışma olursa: kullanıcının son sözü › `CLAUDE.md` › `docs/` › eski notlar.

## Kullanıcıyla çalışma
- Türkçe konuş; videodaki yazı ve ses İngilizce.
- Soru sorması "yap" demek değildir. Video üretimine ancak açıkça istediğinde başla ("yap", "başla", "her şey sende" gibi). İşi tümüyle devrettiyse ara onay isteme; bitmiş ve kontrol edilmiş teslim et.
- Kodla üretilen **Three.js/shader** videolarda kendiliğinden render alma: kodu yaz, tarayıcıda açıp izleyebileceği hâle getir. Render'ı o isterse al. (E023 bu tercihten önce render edildi.)
- Video, kaynağı hiç okumamış birine de anlaşılır olmalı ve dersini açıkça söylemeli. Süre için genel tercih yaklaşık 70 sn; istekte başka süre varsa o geçerli.
- Telefondan okunacak belge ve raporlarda yazı küçük olmasın.
- Düzeni yalın tut; gereksiz dosya, betik ve kural ekleme.

## Araçtan bağımsız okuma
- `SendUserFile` geçen yerler: teslim dosyalarını (`out/<ID>.mp4`, `captions.srt`, `out/<ID>/kapak1–3.png`) kendi aracının yoluyla kullanıcıya ver.
- "Claude Project" bir kopyadır; ona erişimin yoksa o adımı atla. **Kaynak gerçek bu depodur.**
- `docs/02`, `docs/05` ve `docs/13`'te adı geçen skill, alt ajan (`dogruluk-denetcisi`, `izleyici-gozu`) ve `tools/qa.py` gibi betikler eski depodandır, burada yoktur. Kontrolü kendin yap: kaynakları birincil metinden doğrula, `tools/qa_video.py` ve `tools/safezone.py` çalıştır, anahtar karelere bak.

## Depoda olmayanlar
- Bitmiş videolar ve kapak çıktıları (`out/`), ses ara dosyaları (`timing/`): git dışı, betiklerle yeniden üretilir.
- `public/ep/e023/plate.mp4` (~210 MB): **E023 onsuz render edilmez.** Üretimi: `episodes/e023-find-one-crack.md`.
- E001–E014 kaynakları ve `episodes/adaylar/`: eski depoda.

## Bitirirken
Aynı commit'te: kod, `public/ep/<id>/`, `tools/eNNN_audio.py`, `episodes/<id>.md`, `CLAUDE.md` dersleri, README bölüm tablosu, `docs/05` ve `docs/12` satırları; sonra push. Bu depo **herkese açıktır**: kişisel bilgi, anahtar ya da parola koyma.
