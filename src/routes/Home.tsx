import { Link } from 'react-router-dom'
import { aboutProse, profile } from '../content/content'
import { Damavand } from '../sections/Damavand'
import { Cutaway } from '../sections/Cutaway'
import { Atlas } from '../sections/Atlas'

export default function Home() {
  return (
    <>
      <Damavand />
      <Cutaway />
      <Atlas />
      <section className="mt-person" id="about" aria-label="About me">
        <img src="/images/me.jpg" alt={profile.name} width="541" height="541" loading="lazy" />
        <div>
          <h2>About me</h2>
          {aboutProse.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <Link className="jump" to="/cv/">
            View my CV →
          </Link>
        </div>
      </section>
    </>
  )
}
