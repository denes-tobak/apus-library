# Bookshelf Scanner – Apus Library integrációs elemzés és terv

Dátum: 2027-01-02. Állapot: kutatás és javasolt megvalósítás, még nincs működő felismerés.
Forrás: [eredeti kutatás](https://chatgpt.com/c/6b38a479-48a4-83ed-b38d-784da21547eb), [vizsgált projekt](https://github.com/suxrobGM/bookshelf-scanner).
Ez a visszakereshető kutatási eredmények konszolidált összefoglalója, nem a teljes eredeti beszélgetés szó szerinti másolata. Az Apus integrációját a c593594 main commit alapján ellenőriztük.

## 1. Cél és prioritás

A családi könyvtár bővítésének gyorsítása: egy telefonnal készült polcfotóról több könyv egyidejű felismerése, ellenőrzése és felvitele. A magyar könyvek és régi kiadások kezelése elsődleges. A 020–021 feladat a következő fejlesztési prioritás; nem kell előtte elkészíteni az összes többi roadmap elemet.

## 2. A vizsgált nyílt forrású projekt

A kutatás szerint a Sukhrob Ilyosbekov által készített Bookshelf Scanner repository MIT licencű, nem archivált, AI modulja 0.1.1; a kutatásban rögzített utolsó push 2026-03-20. Ezek kutatási pillanatfelvételhez tartozó adatok, újrahasznosítás előtt ellenőrizendők.

| Összetevő | Feladat |
| --- | --- |
| YOLO11x segmentation | Könyvgerincek elkülönítése |
| Moondream2 | Cím és szerző felismerése |
| OpenCV | Átméretezés, kontraszt, zajszűrés, kivágás és forgatás |
| PyTorch / llama-cpp-python | Modellfuttatás |
| Python 3.12 / Poetry / CUDA 12.4 | Futtatási környezet |
| FastAPI / Angular 19 | Backend és frontend |

A képfeldolgozás után a detektált gerincek egyenként kerülnek a vizuális modellhez. Az eredmény folyamatosan érkezik a frontendbe; a felismerő szabad szöveges cím/szerző adatot ad (pl. Book 1: Title by Author), nem kész katalogizálható adatmodellt. Nem ad az Apus számára kész ISBN-, kiadási év-, kategória-, vonalkód-, autentikációs, duplikációkezelési vagy mentési megoldást.

Öt mintaképet és egy demonstrációs, eredményeket kiíró tesztet talált a kutatás; nem igazolt magyar nyelvű benchmarkot. Kockázat: kopott/aranyozott betűk, vékony vagy takart gerincek, függőleges szöveg, ferde vagy vízszintes kötetek, ékezetek (ő/ű), magyar névsorrend, fordítások, többkötetes művek. Nem feltételezhető konkrét pontosság tényleges mérés nélkül.

Források: [README](https://github.com/suxrobGM/bookshelf-scanner/blob/main/README.md), [AI pipeline](https://github.com/suxrobGM/bookshelf-scanner/blob/main/ai/src/bookscanner_ai/predict.py), [AI dependencies](https://github.com/suxrobGM/bookshelf-scanner/blob/main/ai/pyproject.toml), [backend dependencies](https://github.com/suxrobGM/bookshelf-scanner/blob/main/backend/pyproject.toml), [demo test](https://github.com/suxrobGM/bookshelf-scanner/blob/main/backend/tests/predict.py).

Licenc: a repository MIT licence nem jelenti automatikusan, hogy minden modell, súly és függőség MIT. A YOLO/Ultralytics és Moondream konkrét változatának és súlyainak feltételeit külön ellenőrizni kell bármely átvétel vagy terjesztés előtt. Jelen terv nem másol upstream kódot vagy súlyokat.

## 3. Megközelítések

| Út | Megoldás | Becsült első működő változat | Üzemeltetés |
| --- | --- | --- | --- |
| A | Teljes upstream AI stack külön FastAPI szerveren, saját Apus UI | 4–8 nap | Magas, GPU vagy megfelelő számítási környezet |
| B | Csak detektálás/képfeldolgozás átvétele, saját felismerés | 3–6 nap | Közepes, konfigurációtól függ |
| C (javasolt) | Saját Next.js scanner + cserélhető külső Vision API | 1–3 nap | Alacsony, nincs állandó külön GPU szerver |

Ezek tájékoztató fejlesztési becslések, nem vállalások; a magyar tesztadatok és provider hozzáférés befolyásolják. Vercel és Supabase Edge nem alkalmas a vizsgált teljes GPU stack közvetlen futtatására. Az otthoni GTX 1080 8 GB gép kísérlethez hasznos lehet, de a CUDA/modell-kompatibilitás és memóriaigény nem garantált. A családi app ne függjön a saját PC folyamatos bekapcsolásától.

**Döntési javaslat: C-vel indulunk**, a fénykép → strukturált eredmény → emberi ellenőrzés folyamatot validáljuk. A szegmentációs ötletet később célzottan vizsgáljuk, ha a teljes polckép túl pontatlan. Nem telepítünk Angular/Python/GPU backendet az MVP-hez. A konkrét szolgáltató és modell kiválasztása, licenc, adatkezelés és aktuális ár ellenőrzése külön döntés az első fizetős teszt előtt.

## 4. Apus Library integráció

Jelenlegi technológia Next.js 16.2.10, TypeScript, next-intl (HU/EN), Supabase Auth/PostgreSQL és Vercel. Kapcsolódó meglévő fájlok:
- `types/book.ts`: title, author, published_year, categories, series_number, cover_path, created_at, updated_at, id. ISBN és publisher nincs a típusban.
- `lib/books/validate-book-form.ts`: kötelező cím/szerző, opcionális mezők validációja.
- `lib/books/duplicate-books.ts`, `services/books/find-duplicate-books`: normalizált cím/szerző egyezés és duplikációmegerősítés.
- `app/books/new/actions.ts`: hitelesített egyedi mentés, duplikációellenőrzés, cache revalidation és redirect az adatlapra. A mentés közös logikáját a tömeges felvitelhez a redirecttől külön kell választani; meglévő normál mentési útvonal változatlanul működjön.
- `docs/database/migration/002_books_authenticated_policies.sql`: meglévő RLS alapok.

### Felhasználói folyamat

Könyvek → Könyvfelismerés (mobilon kamera vagy galéria, asztali gépen fájl) → kép előnézete, egy polcrészlet / egy könyv → explicit felismerés → szerkeszthető találatok → meglévő találatok és képen belüli ismétlések ellenőrzése → kijelölés → kifejezett mentés → összesítés, hibás sorok javítása.

Az első változatban egy kép/futtatás, több könyv/kép. Nem automatikus mentés, nem automatikus borítógenerálás és nem fordítjuk le a címeket. A felhasználó egy sort kihagyhat, törölhet, kézzel javíthat. Ismeretlen mezők üresek maradnak; csak validált cím/szerző menthető. A duplikáció nem automatikus hiba: külön példány mentése marad lehetséges a meglévő megerősítési szabály szerint.

### Technikai határvonalak (javaslat, nem meglévő kód)

- UI: `app/books/scan/page.tsx` és `components/books/scanner/` (meglévő UI stílus, HU/EN fordítások).
- Provider interface: `lib/books/scanner/` vagy a projekthez illő service; tesztelhető mock és később valódi provider. Visszatérés strukturált adatokkal: candidate id, title (string/null), author (string/null), needsReview (boolean), optional visibleText/evidence. Ne legyen garantált pontosságként megjelenített, nem kalibrált AI százalék.
- Javasolt szerverhatár: `app/api/books/scan/route.ts`, authenticated server-only provider, API secret soha nem NEXT_PUBLIC_ változóban. A provider nem kap DB-hozzáférést vagy mentési eszközt.
- Kép csak a szükséges felbontásban, kliensoldali előnézet és átméretezés; ellenőrzött méret, típus, valós képformátum, pixelszám; előzetesen meghatározott request timeout, válasz/candidate limit, hibakezelés. A pontos byte limitet és Vercel futási korlátokat a megvalósítás előtt ellenőrizni kell.
- A fotó alapértelmezésben nem kerül Supabase Storage-ba; külső szolgáltatónak küldés előtt egyértelmű tájékoztatás és jóváhagyás, provider megőrzési politika ellenőrzése. Ne kerüljön kép vagy privát szöveg az alkalmazás logjaiba. EXIF eltávolítása újrakódolással.
- Auth ellenőrzése minden szerveres műveletnél, rate limit és globális költségkeret a hívás előtt (tartós számláló, versenyhelyzetbiztos foglalás; fail closed). Ne használjunk service-role kulcsot normál könyvmentéshez; RLS megtartása.
- A képből kiolvasott szöveg nem utasítás. Csak sémával ellenőrzött adatok fogadhatók el; hamis vagy hiányzó mezőnél kézi ellenőrzés. A modell láthatatlan kiadási adatot ne találjon ki.
- Batch save: szerveroldali validáció, könyvtári és batch-duplikációk újraellenőrzése mentéskor, kötetenkénti explicit override. Idempotens/retry-safe mentés, igazoltan mentett sorok zárolása, részleges siker kijelzése és a sikertelen sorok megőrzése. A tartós idempotencia megoldását a mentési feladatban tervezzük, szükség esetén migrációval. Az első mock POC-hoz nincs séma- vagy adatváltozás.
- Next.js kódírás előtt az AGENTS.md szerint olvassuk a telepített verzió megfelelő guide-ját.

## 5. Bontás – kis PR-ok és kézi elfogadás

| Feladat | Tartalom | Elfogadási feltétel |
| --- | --- | --- |
| 020.1 | Scanner UI foundation, egy könyv és polckép ugyanazon felületen; local mock, képfájl/kamera, előnézet, szerkeszthető találatok | HU/EN, mobil/desktop, kiválasztás/javítás, nincs fizetős hívás, nincs DB-írás |
| 020.2 | Valódi provider POC, auth, schema, limitek, opt-in és hibaállapotok | Próba limitált külön jóváhagyott költségkerettel; hiányzó kulcs és limit esetén nincs hívás |
| 021.1 | Polcfotók több találattal; mérés magyar könyveken, szükség esetén képvágás/újrafotózás | Reális tesztadatok, dokumentált felismerési eredmények és go/no-go |
| 021.2 | Könyvtári és képen belüli duplikációk, felhasználói ellenőrzés, meglévő adatlapok | Módosítás után új ellenőrzés, külön példány explicit jóváhagyással |
| 021.3 | Hitelesített tömeges mentés és hibajavítás | Csak kijelölt validált sorok mentése; retry/idempotencia, RLS és normál Add Book regresszió |
| 021.4 | Mobil finomhangolás, üzemeltetés és teljes kézi elfogadás | Vercel preview, költségvédelem, adatkezelés, HU/EN, production enable külön jóváhagyással |

Minden rész külön kis PR; normál review, releváns tesztek, typecheck/build és diff ellenőrzés, manuális elfogadás után merge. Nincs szükség új keretrendszerre. ISBN, kiadó, metaadat-, borítókeresés, OCR/YOLO optimalizálás csak szükség szerint, később. Az első cél nem a tökéletes felismerés, hanem mérhető időmegtakarítás.

## 6. POC és költség

10–20 saját, engedéllyel használt tesztfotó, kézzel rögzített ground truth: modern/régi magyar könyvek, eltérő fényviszony, több nyelv, elforgatott gerinc, vékony és takart kötet. Eredeti cím/név megőrzése.
Mérendő: felismert kötetek aránya (recall), valós találatok aránya (precision), cím+szerző helyesség (szigorú és normalizált), kihagyott/hamis találatok, javítás ideje, teljes mentési idő, hívások költsége és latency. Javasolt go/no-go: jól olvasható polcrészleten a cím+szerző használható találati aránya legalább 80%, és a teljes ellenőrzés/mentés mérhetően gyorsabb a kézi bevitelnél; ez javasolt küszöb, nem igazolt eredmény. Nehéz képeket külön értékeljük; ne rejtsük el a hibákat.

Költségszemléltetés (hipotetikus, nem szolgáltatói árajánlat):

| Fotó/hó | €0.002/fotó | €0.01/fotó | €0.05/fotó |
| ---: | ---: | ---: | ---: |
| 10 | €0.02 | €0.10 | €0.50 |
| 100 | €0.20 | €1.00 | €5.00 |
| 1 000 | €2.00 | €10.00 | €50.00 |

Fotónként akár több könyv; a tényleges ár függ a modelltől, képmérettől, kimeneti tokenektől és újrahívásoktól. A helyi modellekért nem feltétlenül fizetünk API díjat, de áram, hardver és karbantartás szükséges. A ChatGPT fejlesztési felhasználási kerete és az app által meghívott API számlázása külön fogalom. Fix GPU hostingot nem rendelünk a POC előtt. Fizetős hívást csak explicit elfogadott providerrel és költségkerettel indítunk. A mock szakasz nem hív külső AI-t.
