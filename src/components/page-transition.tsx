import { motion, useReducedMotion } from "motion/react"
import {
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  createPath,
  Link,
  useLocation,
  useNavigate,
  type LinkProps,
  type NavigateOptions,
  type To,
} from "react-router"

type TransitionPhase = "idle" | "enter" | "hold" | "exit"

type PageTransitionContextValue = {
  startPageTransition: (to: To, options?: NavigateOptions) => Promise<void>
}

const PageTransitionContext = createContext<PageTransitionContextValue | null>(null)

const enterDuration = 0.78
const holdDuration = 0.36
const exitDuration = 0.78

const sleep = (seconds: number) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, seconds * 1000)
  })

function toPath(to: To) {
  return typeof to === "string" ? to : createPath(to)
}

function shouldHandleClick(event: MouseEvent<HTMLAnchorElement>, target?: string) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    (!target || target === "_self")
  )
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<TransitionPhase>("idle")
  const isTransitioning = useRef(false)
  const location = useLocation()
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" })
  }, [location.pathname])

  const startPageTransition = useCallback(
    async (to: To, options?: NavigateOptions) => {
      if (isTransitioning.current) {
        return
      }

      const currentPath = createPath(location)
      const nextPath = toPath(to)

      if (currentPath === nextPath || prefersReducedMotion) {
        navigate(to, options)
        return
      }

      isTransitioning.current = true
      setPhase("enter")
      await sleep(enterDuration)
      setPhase("hold")
      navigate(to, options)
      await sleep(holdDuration)
      setPhase("exit")
      await sleep(exitDuration)
      setPhase("idle")
      isTransitioning.current = false
    },
    [location, navigate, prefersReducedMotion],
  )

  const contextValue = useMemo(() => ({ startPageTransition }), [startPageTransition])

  return (
    <PageTransitionContext value={contextValue}>
      {children}
      {phase !== "idle" ? (
        <motion.div
          animate={{ y: phase === "exit" ? "-100%" : "0%" }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-aberdeen-blue"
          initial={{ y: "100%" }}
          transition={{
            duration: phase === "hold" ? 0 : phase === "exit" ? exitDuration : enterDuration,
            ease: [0.76, 0, 0.24, 1],
          }}
        >
          <img alt="" className="w-24 md:w-32" src="/brand/aberdeen-monogram-peach.png" />
        </motion.div>
      ) : null}
    </PageTransitionContext>
  )
}

export function useInternalLinkClick() {
  const transition = useContext(PageTransitionContext)

  return useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      const anchor = event.currentTarget
      if (!transition || event.defaultPrevented || !shouldHandleClick(event, anchor.target)) return

      const url = new URL(anchor.href)
      const isFile = /\.[^/]+$/.test(url.pathname)
      if (
        url.origin !== window.location.origin ||
        url.pathname === window.location.pathname ||
        isFile
      ) {
        return
      }

      event.preventDefault()
      void transition.startPageTransition(`${url.pathname}${url.search}${url.hash}`)
    },
    [transition],
  )
}

export function TransitionLink({
  onClick,
  preventScrollReset,
  relative,
  reloadDocument,
  replace,
  state,
  target,
  to,
  ...props
}: LinkProps) {
  const transition = useContext(PageTransitionContext)

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      onClick?.(event)

      if (
        !transition ||
        event.defaultPrevented ||
        reloadDocument ||
        !shouldHandleClick(event, target)
      ) {
        return
      }

      event.preventDefault()
      void transition.startPageTransition(to, { preventScrollReset, relative, replace, state })
    },
    [onClick, preventScrollReset, relative, reloadDocument, replace, state, target, to, transition],
  )

  return (
    <Link
      onClick={handleClick}
      preventScrollReset={preventScrollReset}
      relative={relative}
      reloadDocument={reloadDocument}
      replace={replace}
      state={state}
      target={target}
      to={to}
      {...props}
    />
  )
}
