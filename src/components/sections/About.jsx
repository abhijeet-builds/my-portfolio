import { useCardTilt } from '@hooks/useCardTilt'
import { SITE } from '@lib/constants'
import aboutPhoto from '../../assests/images/58142 (1).webp'

function BentoBox({ children, className = '', style = {} }) {
  const { ref, onMouseMove, onMouseLeave } = useCardTilt({ maxTiltX: 5, maxTiltY: 7, perspective: 900 })
  return (
    <div
      ref={ref}
      className={`b-box ${className}`}
      style={{ ...style, transformStyle: 'preserve-3d' }}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
    >
      {children}
    </div>
  )
}

/**
 * About
 * Bento grid layout — photo · name · bio · open-to-work · stats · LinkedIn CTA
 * (7 Certs and 10+ Projects cards intentionally removed per design decision)
 */
export function About() {
  return (
    <section id="about">
      <p className="section-label reveal">About Me</p>
      <h2 className="section-title reveal">WHO I AM</h2>

      <div className="bento-grid reveal">

        {/* Photo */}
        <BentoBox className="b-photo">
          <img
            className="b-photo-inner"
            src={aboutPhoto}
            alt="Abhijeet Verma portrait"
            loading="lazy"
            decoding="async"
          />
        </BentoBox>

        {/* Name */}
        <BentoBox className="b-name">
          <h3>ABHIJEET<br /><span>VERMA</span></h3>
          <p>Software Engineer · Full Stack · AI Systems · {SITE.location}</p>
        </BentoBox>

        {/* Bio */}
        <BentoBox className="b-bio">
          <p>
            Building production React features for an enterprise banking onboarding platform at{' '}
            <strong>LTIMindtree</strong>, integrating frontend workflows with{' '}
            <strong>Java and Spring Boot APIs</strong>. Outside work, I build AI/LLM systems and
            interaction-focused frontend studies. B.Tech in Computer Science &amp; Engineering,
            with an AI &amp; ML specialization.
          </p>
        </BentoBox>

        {/* Open to Work */}
        <BentoBox className="b-status">
          <div className="b-status-dot" aria-hidden="true" />
          <h4>OPEN TO WORK</h4>
          <p>Software Engineering<br />Full Stack · AI Systems</p>
        </BentoBox>

        {/* Stats */}
        <BentoBox className="b-stat"><div className="n">3</div><div className="l">Roles at LTIMindtree</div></BentoBox>
        <BentoBox className="b-stat"><div className="n">~25%</div><div className="l">Page Load ↓</div></BentoBox>
        <BentoBox className="b-stat"><div className="n">~30%</div><div className="l">Support Tickets ↓</div></BentoBox>

        {/* CTA */}
        <BentoBox className="b-cta">
          <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer" className="b-cta-link">
            LINKEDIN PROFILE ↗
          </a>
        </BentoBox>

        <BentoBox className="b-stat"><div className="n">8.5</div><div className="l">CGPA</div></BentoBox>

      </div>
    </section>
  )
}
