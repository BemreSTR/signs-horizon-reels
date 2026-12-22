# E023 · Find One Crack (Mülk 67:3–4)

Seslendirmesiz, müzikli, 40,0 sn (37,0 içerik + 3 sn marka outro = 1200 kare), 120 BPM ızgara, döngülü. **Tek kesintisiz üç boyutlu çekim (Three.js):** göz bebeğinden dalış → gece Dünya'sı ve gün doğumu → Ay → Satürn halkaları → gerçek yıldızlar → Samanyolu → galaksiler → kozmik ağ → aynı yolun tamamı tersine → yeniden göz. Kamera hareketi ayetin cümlesidir: bakış gider, bir daha gider, yorgun döner.

**İddia cümlesi:** 67:3–4 dinleyiciyi göğe bakmaya ve bir çatlak aramaya çağırır, sonra bakışın bir şey bulamadan yorulup döneceğini söyler. Video bu daveti bugün bildiğimiz mesafelerle gezdirir. "Ayet şu galaksiyi haber verdi" demez: rakamlar astronominin, davet Kur'an'ın (34,35–37,0'da ekranda).

## Kaynaklar (22 Ara 2026)
- **Ayet:** Quran.com API `text_uthmani` → `public/ep/e023/verse.json` (67:4 tamamı ve 67:3'ün son cümlesi API metniyle karakter karakter eşleşti). Çeviri **bize ait**, çip: "OUR TRANSLATION".
- **"Crack" (*fütûr*):** İbn Kesîr: İbn Abbas, Mücâhid, Dahhâk, Sevrî "yarıklar"; Süddî "yırtıklar"; Katâde "kusur" (İngilizce sayfadan okundu).
- **"Again, and again" (*kerrateyn*):** lafzen "iki kez". Kurtubî (Arapça): burada maksat **çokluk**, *et-teksîr*. Taberî (Arapça): "bir defadan sonra bir defa daha". Katâde: iki kez. "And again" bu yüzden seçildi.
- **"Humbled, and exhausted" (*hâsien … hasîr*):** İbn Abbas *zelîl* / *kelîl*; Mücâhid, Katâde *sâğır*; "yorgunluktan kesilmiş" (İbn Kesîr, Taberî, Kurtubî; Arapça).
- **"The sky didn't run out. Your eyes did."** bizim özetimiz; dayanağı Taberî'nin İbn Zeyd'den aktardığı açıklama (göz çatlak ararken bulamadan yorulur) ve İbn Kesîr'in kendi izahı. Ayet metni değildir, tırnak içinde verilmedi.
- **Rakamlar:** Ay'dan ışık 1,3 sn (OpenStax *Astronomy*; ort. 384.000 km) · Satürn'den ~80 dk (ortalama; Dünya–Satürn mesafesine göre yaklaşık 70–90 dk değişir) · Samanyolu ~100.000 ışık yılı çapında (NASA) · en uzak galaksiler: MoM-z14, ışığı 13 milyar yıldan uzun süredir yolda (NASA/STScI, 28 Oca 2026).
- **Risale-i Nur:** bu ayetin işlendiği yer bu oturumda birincil metinden bulunup okunamadı; videoda Risale'ye atıf **yok**.

## Açık bayraklar
1. Yayından önce 67:3–4 metnini quran.com'dan bir kez daha kontrol et.
2. *Fütûr* karşılıkları İbn Kesîr'in İngilizce sayfasından; Arapça/basılı teyit açık (67:4 kısmı Arapça okundu).
3. Ayet "yedi gök"ten söz eder; video bunu hiçbir gök cismiyle eşleştirmez. Sorulursa sabit yorumdaki cümle.

## Görselde ne gerçek, ne temsil
| Sahne | Veri |
|---|---|
| Göz | Koddan: ~70 bin iris lifi tek tek çizildi (`tools/e023/iris.c`). Yalnız iris; yüz, göz kapağı yok |
| Dünya | NASA Blue Marble / Black Marble türevi haritalar (Solar System Scope, **CC BY 4.0**); atmosfer ışın izlemeyle hesaplandı. Kare: Nil deltası, Levant, Anadolu, Hazar |
| Ay | NASA LRO renk haritası (SVS 4720) ve **LOLA yükseklik verisi**; gölgeler bu yükseklikten hesaplandı |
| Satürn | Solar System Scope haritaları (CC BY 4.0) |
| Yıldızlar | **HYG kataloğu**, 109.400 yıldız, gerçek konum ve renk (CC BY-SA 4.0) |
| Samanyolu | Koddan model (çubuklu, dört kollu; `galaxy.c`). Fotoğraf değil |
| Kozmik ağ | **Kendi N-cisim simülasyonumuz**: 16,7 milyon parçacık, ΛCDM (`nbody.py`). "Every dot is a galaxy" temsilîdir: nokta ≈ bir galaksi kütlesinde madde |
Ölçekler sıkıştırılmıştır (gerçek mesafelerle Ay 0,5°'dir). Galaksi boyutları görünsün diye ~2–3 kat büyütüldü.

## Kurgu (saniye)
| sn | Görsel | Yazı |
|---|---|---|
| 0–2,5 | iris tam ekran, yazı göz bebeğinin içinde; 0,5'te kelime ortadan çatlar | FIND ONE CRACK IN THE SKY. · 1,2: THE QUR'AN DARES YOU. |
| 2,5–4,35 | göz bebeğine dalış, içinden Dünya çıkar | |
| 4,3–7,4 | gece Dünya'sı, 6,0'da gün doğumu | 67:3 · فَٱرْجِعِ ٱلْبَصَرَ هَلْ تَرَىٰ مِن فُطُورٍ · "SO LOOK AGAIN: DO YOU SEE ANY CRACKS?" |
| 7,3–10 | Ay | LIGHT FROM THE MOON: 1.3 SECONDS |
| 10–12,9 | Satürn, 12,9'da halka düzleminden geçiş | LIGHT FROM SATURN: 80 MINUTES |
| 12,9–15 | gerçek yıldızların arasından galaksi dışına | |
| 15–18 | Samanyolu | ACROSS THE MILKY WAY: 100,000 YEARS |
| 18–21 | galaksiler | FROM THE FARTHEST GALAXIES: 13 BILLION YEARS |
| 21–23 | kozmik ağın içi | EVERY DOT IS A GALAXY. |
| 23,3–25,75 | bütün ağ bir küre; müzik neredeyse susar | 67:4 · "THEN LOOK AGAIN, AND AGAIN." |
| 25,5–29,3 | her ölçek tersine akar, göz bebeği yazının etrafında kapanır | يَنقَلِبْ إِلَيْكَ ٱلْبَصَرُ · YOUR SIGHT COMES BACK TO YOU |
| 29,3–31,2 | yorgun göz (solgun), korneada galaksi yansıması | خَاسِئًا وَهُوَ حَسِيرٌ · HUMBLED, AND EXHAUSTED." |
| 31,4–34,1 | bebek küçülüp açılır | THE SKY DIDN'T RUN OUT. YOUR EYES DID. |
| 34,35–37 | | HONEST LENS · THE NUMBERS: ASTRONOMY. THE DARE: THE QUR'AN. |
| 37–40 | marka outro, kare 0'a iner | |

## Kapaklar
`out/E023/kapak1–3.png` (`src/e023/Covers.tsx`): 1 FIND ONE CRACK IN THE SKY. · 2 LOOK AGAIN. (göz bebeğinin içinde Dünya) · 3 EVERY DOT IS A GALAXY.

## Yayın metni önerisi (İngilizce, CTA yok)
İlk satır: *The Qur'an dares you to find one crack in the sky. Then it tells you what will happen to your eyes.*
Devamı: *Surah al-Mulk 67:3–4, our translation. The distances are astronomy's; the dare is the Qur'an's. Real stars (HYG catalogue, CC BY-SA 4.0), real Moon relief (NASA LRO/LOLA), planet maps by Solar System Scope (CC BY 4.0), and a cosmic web from our own N-body simulation. How far would you have to look before you stopped?*
Hashtag: #quran #space #universe #astronomy #islam
Sabit yorum: *Sources: Qur'an 67:3–4 (Quran.com). "Cracks" = futūr as explained by Ibn ʿAbbās and Mujāhid (Ibn Kathīr); "again and again" follows al-Qurṭubī on karratayn. Distances: NASA, OpenStax Astronomy; farthest galaxy so far MoM-z14 (NASA/STScI, Jan 2026). The verse speaks of seven heavens; we don't match them to anything in the picture. If anything here is wrong, tell me and I'll correct it.*
Yapay zekâ/sentetik içerik beyanı: görüntü ve ses kodla üretildi, yüklemede işaretle.

## Yeniden üretim
```bash
npm install && pip install -r requirements.txt
node tools/e023/plate.mjs film                    # Three.js filmi -> out/e023/plate.mp4 (GPU'suz ~1 saat; GPU varsa ANGLE=gl ya da metal)
cp out/e023/plate.mp4 public/ep/e023/plate.mp4    # Remotion bunu okur (git dışı)
tools/render.sh E023 && PYTHONPATH=tools python3 tools/e023_audio.py && python3 tools/master.py E023 40.0
node tools/e023/plate.mjs stills /tmp/s 5.6 24.5  # tek kareler (hızlı deneme: --scale=0.4 --sub=2)
```
Dokular `public/ep/e023/` içinde hazır. Sıfırdan: `iris.c`, `galaxy.c`, `nbody.py`, sonra `prep.py` (indirilen haritalardan). Kamera ve zaman: `tools/e023/world/path.js`; gölgelendiriciler `glsl.js`; sahne `main.js`. Yazılar: `src/e023/`. Zamanlar üç yerde aynıdır: `path.js`, `src/e023/timeline.ts`, `tools/e023_audio.py`.

## Ölçüm (22 Ara 2026)
`out/E023.mp4` 1080×1920, 30 fps, 40,0 sn; −14,0 LUFS, tepe −1,1 dBTP, LRA 6,0. `qa_video.py`: donuk kare yok; >%60 parlak kare yok; 1 sn'de en çok 2 büyük parlaklık dönüşü; döngü dikişi 3,45 (tipik kare farkı 3,38). "Siyah kare" uyarıları yıldızlı boşluktur (7,6–8,1 ve 10,2. sn). Yazılar x 181–897 içinde. İlk render'da bulunup düzeltilenler: 9,63'te tek karelik Ay sıçraması (kalkış eğrisi 5,6 → 9), dönüş bölümünde ışık çakması (kare ortalamasına göre pozlama sınırlayıcı), Remotion'ın video önbelleği yüzünden bellek taşması (`render.sh` artık sınırlar).
