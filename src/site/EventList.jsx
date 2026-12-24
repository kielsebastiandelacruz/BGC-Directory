// Featured events: coming events first (soonest first), then events with no
// date, then past events
function sortEvents(events, today) {
  const upcoming = events.filter((item) => item.event_date >= today && item.event_date)
  const undated = events.filter((item) => !item.event_date)
  const past = events.filter((item) => item.event_date && item.event_date < today)
  return [...upcoming.reverse(), ...undated, ...past]
}

function EventList({ events }) {
  // Today's date in the Philippines, written like 2027-01-20
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })

  return (
    <ul className="event-list">
      {sortEvents(events, today).map((item) => {
        const date = item.event_date && new Date(`${item.event_date}T00:00:00`)
        return (
          <li key={item.id} className="event">
            {date && (
              <time className="event-date" dateTime={item.event_date}>
                <span>{date.toLocaleDateString('en-PH', { month: 'short' })}</span>
                <strong>{date.getDate()}</strong>
                <span>{date.getFullYear()}</span>
              </time>
            )}
            <div className="event-text">
              <h3>{item.title}</h3>
              {item.event_date === today && <p className="event-today">Happening today</p>}
              {date && item.event_date < today && <p className="quiet">This event has ended</p>}
              {item.description && <p className="keep-lines">{item.description}</p>}
            </div>
            {item.image_url && <img src={item.image_url} alt="" loading="lazy" />}
          </li>
        )
      })}
    </ul>
  )
}

export default EventList
