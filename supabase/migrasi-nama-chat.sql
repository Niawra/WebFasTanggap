-- Nama pengirim di obrolan laporan (website + aplikasi Android).
--
-- Masalah: siswa tidak boleh membaca baris profiles milik petugas (RLS), jadi di
-- obrolan nama petugas tampil sebagai "Pengguna"/"Petugas" saja.
-- Fungsi ini hanya membuka nama (nama panggilan + nama lengkap + peran) dari orang
-- yang terlibat di SATU laporan: pelapor, petugas penanganan, dan pengirim pesan.
-- Yang boleh memanggil: petugas, atau pelapor laporan itu sendiri.
-- Aman dijalankan berulang kali. Tidak mengubah tabel apa pun.

create or replace function public.nama_chat(p_id uuid)
returns table (id uuid, full_name text, nickname text, role text)
language sql
stable
security definer
set search_path to 'public'
as $$
  select p.id, p.full_name, p.nickname, p.role
    from public.profiles p
   where exists (
           select 1 from public.reports r
            where r.id = p_id
              and (public.current_role() = 'petugas' or r.reporter_id = auth.uid())
         )
     and (
           p.id in (select r.reporter_id from public.reports r where r.id = p_id)
        or p.id in (select r.assigned_to from public.reports r where r.id = p_id)
        or p.id in (select m.sender_id from public.report_messages m where m.report_id = p_id)
         );
$$;

revoke all on function public.nama_chat(uuid) from public;
grant execute on function public.nama_chat(uuid) to authenticated;
