import { Header } from "@/components/navigation/header"

type Props = Readonly<{
  children: React.ReactNode
  modal: React.ReactNode
}>

export default function NavigationLayout({ children, modal }: Props) {
  return (
    <>
      <Header />
      <main>{children}</main>
      {modal}
    </>
  )
}
