// Buttons to reach a company outside this website
function ContactLinks({ company }) {
  const { contact_number: phone, email, maps_url: maps } = company
  if (!phone && !email && !maps) return null

  return (
    <div className="contact-links">
      {phone && (
        <a className="btn" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>Call {phone}</a>
      )}
      {email && <a className="btn btn-light" href={`mailto:${email}`}>Email</a>}
      {maps && (
        <a className="btn btn-light" href={maps} target="_blank" rel="noreferrer">
          Open in Google Maps
        </a>
      )}
    </div>
  )
}

export default ContactLinks
