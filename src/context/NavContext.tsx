'use client'
import React, { createContext, useContext, useState } from 'react'

const NavContext = createContext({ isNavOpen: false, openNav: () => { }, closeNav: () => { } })

export const NavProvider = ({ children }: { children: React.ReactNode }) => {
    const [isNavOpen, setIsNavOpen] = useState(false)
    return (
        <NavContext.Provider value={{ isNavOpen, openNav: () => setIsNavOpen(true), closeNav: () => setIsNavOpen(false) }}>
            {children}
        </NavContext.Provider>
    )
}

export const useNav = () => useContext(NavContext)