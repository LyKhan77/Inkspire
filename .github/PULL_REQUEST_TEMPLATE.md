## Ringkasan

Jelaskan perubahan dan alasan singkatnya.

## Jenis perubahan

- [ ] Perbaikan bug
- [ ] Fitur/perubahan perilaku
- [ ] Dokumentasi/arsitektur
- [ ] Packaging/deployment

## Pemeriksaan

- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] E2E relevan (`npm run test:e2e` atau production)
- [ ] Gate Docker/LAN relevan (jika deployment berubah)

## Checklist

- [ ] Perubahan terfokus dan tidak menyertakan `.env`, token, sertifikat privat, atau data mesin pribadi.
- [ ] Dokumentasi/changelog diperbarui bila perilaku atau workflow berubah.
- [ ] Test ditambahkan/diperbarui untuk perubahan penting (data loss, security, race, lifecycle).
- [ ] Lisensi dan third-party notices tetap sesuai.
