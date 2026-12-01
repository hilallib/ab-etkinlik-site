/* Yaklaşan çağrı son tarihleri (fon haritası + ana sayfa geri sayımı).
   KURAL: yalnız kaynaklı tarih. Her kayıt: ad, tarih (ISO, saat dilimiyle), kaynak (ad + adres), teyit (resmî rehberde doğrulandı mı).
   Tarihi geçen kayıt otomatik gizlenir. Kayıt yoksa geri sayım hiç gösterilmez.
   Saatler Brüksel saatiyle 17:00 (kış saati, +01:00) = İstanbul saatiyle 19:00. */
window.CAGRILAR = [
  { ad: "Jean Monnet eylemleri (Erasmus+ 2027)", tarih: "2027-02-03T17:00:00+01:00",
    kaynak: { ad: "TU Dresden Avrupa Proje Merkezi duyurusu, 19.11.2026", url: "https://tu-dresden.de/forschung-transfer/news/2026-11-19-erasmus-call-2027?set_language=en" }, teyit: false },
  { ad: "Yükseköğretimde kapasite geliştirme projeleri (Erasmus+ 2027)", tarih: "2027-02-09T17:00:00+01:00",
    kaynak: { ad: "TU Dresden Avrupa Proje Merkezi duyurusu, 19.11.2026", url: "https://tu-dresden.de/forschung-transfer/news/2026-11-19-erasmus-call-2027?set_language=en" }, teyit: false },
  { ad: "Erasmus Mundus eylemi (Erasmus+ 2027)", tarih: "2027-02-16T17:00:00+01:00",
    kaynak: { ad: "TU Dresden Avrupa Proje Merkezi duyurusu, 19.11.2026", url: "https://tu-dresden.de/forschung-transfer/news/2026-11-19-erasmus-call-2027?set_language=en" }, teyit: false },
  { ad: "Teacher Academies 2.0 (Erasmus+ 2027)", tarih: "2027-02-23T17:00:00+01:00",
    kaynak: { ad: "TU Dresden Avrupa Proje Merkezi duyurusu, 19.11.2026", url: "https://tu-dresden.de/forschung-transfer/news/2026-11-19-erasmus-call-2027?set_language=en" }, teyit: false },
  { ad: "İşbirliği ortaklıkları (Erasmus+ 2027)", tarih: "2027-03-09T17:00:00+01:00",
    kaynak: { ad: "TU Dresden Avrupa Proje Merkezi duyurusu, 19.11.2026", url: "https://tu-dresden.de/forschung-transfer/news/2026-11-19-erasmus-call-2027?set_language=en" }, teyit: false }
];
/* Resmî teyit için: Erasmus+ Programme Guide 2027 */
window.CAGRI_REHBER_URL = "https://erasmus-plus.ec.europa.eu/resources-and-tools/documents-and-guidelines/erasmus-programme-guide-2027";
