import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Tempo — Make room for what matters',description:'Your deadlines, your goals, a little more breathing room.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
