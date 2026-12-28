/**
 * Penyimpan nilai kecil di luar komponen, dibaca lewat useSyncExternalStore.
 * Dipakai toast dan konfirmasi supaya bisa dipanggil sebagai fungsi biasa dari mana saja.
 */
export function buatGudang<T>(awal: T) {
  let nilai = awal;
  const pendengar = new Set<() => void>();
  return {
    baca: () => nilai,
    ubah(perubahan: (lama: T) => T) {
      nilai = perubahan(nilai);
      pendengar.forEach((beriTahu) => beriTahu());
    },
    langganan(beriTahu: () => void) {
      pendengar.add(beriTahu);
      return () => {
        pendengar.delete(beriTahu);
      };
    },
  };
}
