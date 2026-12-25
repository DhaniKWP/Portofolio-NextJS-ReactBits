import Sprite from "./components/game/Sprite";
import World from "./components/game/World";
import type { SpriteName } from "./components/game/atlas";
import Bag from "./components/site/Bag";
import CopyEmail from "./components/site/CopyEmail";
import Dig from "./components/site/Dig";
import PauseButton from "./components/site/PauseButton";
import Shot from "./components/site/Shot";
import Zoom from "./components/site/Zoom";
import { AWARD, CONTACT, PROJECTS, type Project } from "./data";

const HOUSE: Record<Project["id"], SpriteName> = {
  nailslap: "b_nailslap",
  sirtrw: "b_sirtrw",
  wijayamotor: "b_wijayamotor",
  lelanginaja: "b_lelanginaja",
};

function Room({ project: p }: { project: Project }) {
  return (
    <article id={p.id} className={`ruang ruang-${p.id}`} aria-labelledby={`${p.id}-judul`}>
      <div className="ruang-gambar">
        {p.pictures.map((pic, i) => (
          <Dig key={pic.name}>
            <Zoom picture={pic} title={i ? `${p.title}, bagian dalam` : p.title} className="bingkai">
              <Shot picture={pic} sizes="(min-width: 960px) 680px, 92vw" />
            </Zoom>
          </Dig>
        ))}
      </div>
      <div className="ruang-teks">
        <Sprite name={HOUSE[p.id]} scale={2} className="ruang-rumah" />
        <h3 id={`${p.id}-judul`}>{p.title}</h3>
        <p className="ruang-info">
          {p.year}
          {p.context && `, ${p.context.charAt(0).toLowerCase()}${p.context.slice(1)}`}
        </p>
        <p>{p.summary}</p>
        {p.features.length > 0 && (
          <ul className="fitur">
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
        <p className="ruang-info">Dibuat dengan {new Intl.ListFormat("id").format(p.tech)}.</p>
        {(p.github || p.live) && (
          <p className="ruang-aksi">
            {p.live && (
              <a className="tombol" href={p.live} target="_blank" rel="noreferrer">
                Buka situs {p.title}
              </a>
            )}
            {p.github && (
              <a className="tombol" href={p.github} target="_blank" rel="noreferrer">
                Kode {p.title} di GitHub
              </a>
            )}
          </p>
        )}
      </div>
    </article>
  );
}

export default function Home() {
  return (
    <>
      <a className="lewati" href="#proyek">
        Langsung ke proyek
      </a>
      <header className="papan">
        <nav aria-label="Navigasi utama">
          <a href="#proyek">Proyek</a>
          <a href="#tentang">Tentang</a>
          <a href="#juara">Juara 3</a>
          <a href="#kontak">Kontak</a>
        </nav>
        <PauseButton />
      </header>

      <main>
        <World />

        <section id="proyek" className="lapis lapis-tanah" aria-labelledby="proyek-judul">
          <div className="isi">
            <h2 id="proyek-judul">Isi tiap bangunan</h2>
            <p className="pembuka">Empat aplikasi web yang saya bangun, dari salon kuku sampai balai warga.</p>
            {PROJECTS.map((p) => (
              <Room key={p.id} project={p} />
            ))}
          </div>
        </section>

        <section id="tentang" className="lapis lapis-gua" aria-labelledby="tentang-judul">
          <div className="isi tentang">
            <div className="tentang-teks">
              <div className="panggung" aria-hidden="true">
                <span className="jalan" />
              </div>
              <h2 id="tentang-judul">Pemilik dunia ini</h2>
              <p>
                Saya mahasiswa Rekayasa Perangkat Lunak di Global Institute, tinggal di Tangerang, Banten. Sebelum kuliah
                saya belajar Teknik Komputer dan Jaringan.
              </p>
              <p>
                Saya mengerjakan aplikasi dari database sampai tampilannya, paling sering dengan Laravel dan MySQL.
              </p>
            </div>
            <div>
              <h3>Isi tas saya</h3>
              <Bag />
            </div>
          </div>
        </section>

        <section id="juara" className="lapis lapis-batu" aria-labelledby="juara-judul">
          <div className="isi juara">
            <span className="obor" aria-hidden="true" />
            <div className="juara-teks">
              <span className="piala" aria-hidden="true" />
              <h2 id="juara-judul">{AWARD.title}</h2>
              <p>{AWARD.issuer}</p>
              <p>{AWARD.date}</p>
              <p>{AWARD.description}</p>
            </div>
            <Dig>
              <Zoom picture={AWARD.picture} title={AWARD.title} className="bingkai">
                <Shot picture={AWARD.picture} sizes="(min-width: 960px) 560px, 92vw" />
              </Zoom>
            </Dig>
            <span className="obor" aria-hidden="true" />
          </div>
        </section>
      </main>

      <footer id="kontak" className="lapis lapis-dasar">
        <div className="isi kontak">
          <Sprite name="mailbox" scale={4} className="kontak-kotak" />
          <div>
            <h2>Sudah sampai dasar</h2>
            <p>Kalau mau membuat aplikasi, atau sekadar bertanya, kirim surat ke alamat ini.</p>
            <a className="surel" href={`mailto:${CONTACT.email}`}>
              {CONTACT.email}
            </a>
            <p className="ruang-aksi">
              <CopyEmail email={CONTACT.email} />
              <a className="tautan" href={CONTACT.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a className="tautan" href={CONTACT.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
              <a className="tautan" href="#atas">
                Naik ke permukaan
              </a>
            </p>
          </div>
        </div>
        <div className="lava" aria-hidden="true" />
      </footer>
    </>
  );
}
