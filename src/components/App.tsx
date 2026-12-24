import React, { useEffect, useState } from 'react'
import PreferencesContext, {
  InstructionMode,
  VisibilityMode,
} from '../contexts/PreferencesContext'
import Footer from './Footer'
import Header from './Header'
import Root from './Root'

const App = () => {
  const [instructionMode, setInstructionMode] = useState<InstructionMode>(() =>
    Number(localStorage.getItem('instructionMode') ?? InstructionMode.Text)
  )
  const [visibilityMode, setVisibilityMode] = useState<VisibilityMode>(() =>
    Number(localStorage.getItem('visibilityMode') ?? VisibilityMode.Visible)
  )

  useEffect(() => {
    localStorage.setItem('instructionMode', JSON.stringify(instructionMode))
  }, [instructionMode])

  useEffect(() => {
    localStorage.setItem('visibilityMode', JSON.stringify(visibilityMode))
  }, [visibilityMode])

  return (
    <PreferencesContext.Provider
      value={{
        instructionMode,
        setInstructionMode,
        visibilityMode,
        setVisibilityMode,
      }}
    >
      <div className="mx-auto max-w-6xl px-6 pb-8 text-gray-100 sm:px-10">
        <Header />
        <Root />
        <Footer />
      </div>
    </PreferencesContext.Provider>
  )
}

export default App
