import { useMemo } from "react"
import qrcode from "qrcode-generator"

/** Quiet zone around the code that scanners need, in modules. */
const MARGIN = 4

/** Draws the code in the browser, so secrets in `value` are never sent to a QR service. */
export function QrCode({ value, label }: { value: string; label: string }) {
  const { path, size } = useMemo(() => {
    const code = qrcode(0, "M")
    code.addData(value)
    code.make()
    const count = code.getModuleCount()
    let path = ""
    for (let row = 0; row < count; row++) {
      for (let column = 0; column < count; column++) {
        if (code.isDark(row, column)) path += `M${column + MARGIN} ${row + MARGIN}h1v1h-1z`
      }
    }
    return { path, size: count + 2 * MARGIN }
  }, [value])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="h-52 w-52 rounded-xl"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  )
}
