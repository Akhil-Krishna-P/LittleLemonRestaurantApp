
import { Link } from 'react-router-dom'

function Home() {
  return (
    <section className="page-section home-section">
      <p className="eyebrow">A TASTE OF THE MEDITERRANEAN</p>
      <h1>Good food brings people together.</h1>
      <p className="intro">
        Welcome to Little Lemon, where fresh ingredients and
        Mediterranean-inspired flavours come together.
      </p>
      <Link to="/reservations" className="primary-button">
        Reserve a table
      </Link>
    </section>
  )
}

export default Home
