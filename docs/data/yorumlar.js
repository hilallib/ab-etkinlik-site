/* Katılımcı yorumları: görsel ve izin alanı. Fotoğraf yalnız izin:"var" ise gösterilir.
   Fotoğraf eklemek: dosyayı docs/assets/img/yorumlar/<ad-soyad-kisaltma>.webp olarak koy, buraya gorsel yolunu yaz,
   Hilal katılımcıdan izni teyit ettiyse izin:"var" yap, sonra `python3 build.py`.
   Fotoğraf yoksa/izin yoksa: ismin baş harfleriyle hologram avatar çizilir (YZ ile üretilmiş yüz KULLANILMAZ).
   Yorum metni sayfa kaynağından gelir; burada yalnız görsel/izin tutulur. Eski Squarespace sayfasında katılımcı fotoğrafı yoktu. */
window.YORUMLAR = {
  "Nilay Aldemir":          { gorsel: null, izin: "yok" },
  "Hasene Gündoğdu":        { gorsel: null, izin: "yok" },
  "Aysel Kahya":            { gorsel: null, izin: "yok" },
  "Murat Urhan":            { gorsel: null, izin: "yok" },
  "Serra Deveci":           { gorsel: null, izin: "yok" },
  "Berat Nedim Şerefoğlu":  { gorsel: null, izin: "yok" }
};
