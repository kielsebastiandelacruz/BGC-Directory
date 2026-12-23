import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

function App() {
  const [message, setMessage] = useState('Connecting...')

  useEffect(() => {
    async function testConnection() {
      const { data, error } = await supabase.from('categories').select('name')
      if (error) {
        setMessage('Error: ' + error.message)
        return
      }
      const names = data.map((category) => category.name).join(', ')

      // This must be blocked, because nobody is signed in
      const { error: addError } = await supabase
        .from('categories')
        .insert({ name: 'Hacker test' })

      setMessage(
        `Categories: ${names || 'none'} | Security: ${addError ? 'working' : 'NOT WORKING'}`,
      )
    }
    testConnection()
  }, [])

  return <h1>{message}</h1>
}

export default App