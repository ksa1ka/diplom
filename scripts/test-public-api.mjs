const urls = [
  'http://89.191.234.25:8080/api/tournaments',
  'http://89.191.234.25:8080/api/tournaments/cmpktgn3f000ijz275hf31r81',
  'http://89.191.234.25/api/tournaments',
]

for (const url of urls) {
  try {
    const res = await fetch(url, { credentials: 'include' })
    const text = await res.text()
    console.log(url, '->', res.status, text.slice(0, 120))
  } catch (e) {
    console.log(url, '-> ERROR', e.message)
  }
}
