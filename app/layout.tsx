import type { Metadata } from 'next'
import './globals.css'
export const metadata: Metadata = {
  title:'CampusPass · Student portal',
  description:'Private student records, alumni search, fees, library loans and NFC attendance.',
  robots:{index:false,follow:false},icons:{icon:'/favicon.svg'}
}
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>
}
