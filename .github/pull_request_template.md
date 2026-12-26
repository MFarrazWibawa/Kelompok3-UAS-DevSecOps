## Deskripsi Perubahan
<!-- Jelaskan fitur, bugfix, atau perubahan konfigurasi pipeline yang dikerjakan -->

## Checklist Sebelum Merge (GitFlow & Branch Protection)
- [ ] Branch berasal dari `develop` (atau `main` untuk `hotfix/*`)
- [ ] Tidak ada credential / secret dalam plaintext
- [ ] Unit test & coverage backend >= 70% lulus (`npm test`)
- [ ] SonarQube Quality Gate hijau (0 BLOCKER/CRITICAL baru, duplikasi < 15%)
- [ ] Minimal 1 reviewer telah menyetujui Pull Request ini
- [ ] Pipeline Jenkins CI berstatus **SUCCESS**

## Bukti Pengujian / Screenshot
<!-- Lampirkan screenshot UI, hasil test, atau pipeline -->
