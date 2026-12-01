import std/[json, macros, strutils, tables]

# Comandos no nível raiz, chamadas prefixadas nos níveis internos.
proc prefix(node: NimNode): NimNode =
  if node.kind != nnkTupleConstr:
    return node
  result = newCall(node[0])
  for index in 1 ..< node.len:
    result.add prefix(node[index])

macro define(name, value: untyped): untyped =
  newLetStmt(name, prefix(value))

const statuses = ["Disponível", "Reservado", "Vendido", "Bloqueado"]

proc lotStatus(lot: JsonNode): string =
  result = lot{"status"}.getStr()
  if result.len == 0:
    result = statuses[0]

proc normalize(value: string): string =
  var inDigits = false
  var digits = ""
  for character in value.toLowerAscii:
    if character in {'0'..'9'}:
      inDigits = true
      digits.add character
    else:
      if inDigits:
        let trimmed = digits.strip(chars = {'0'}, trailing = false)
        result.add (if trimmed.len == 0: "0" else: trimmed)
        digits.setLen(0)
        inDigits = false
      if character in {'a'..'z'}:
        result.add character
  if inDigits:
    let trimmed = digits.strip(chars = {'0'}, trailing = false)
    result.add (if trimmed.len == 0: "0" else: trimmed)

proc matches(lot: JsonNode, query: string): bool =
  if query.len == 0:
    return true
  if query.allCharsInSet({'0'..'9'}):
    let number = lot{"lot"}
    if number.isNil:
      return false
    return normalize(if number.kind == JString: number.getStr() else: $number) == query
  define blockId, (normalize, (getStr, lot{"quadra"}))
  define label, (normalize, (getStr, lot{"label"}))
  label == query or blockId == query or
    (query[^1] notin {'0'..'9'} and blockId.startsWith(query))

proc projectAtlasCatalog(input: cstring, rawQuery: cstring, selectedStatus: cstring): cstring {.exportc.} =
  define lots, (parseJson, $input)
  define query, (normalize, $rawQuery)
  let filter = $selectedStatus
  var counts = initOrderedTable[string, int]()
  for status in statuses:
    counts[status] = 0
  var visible = newJArray()
  for index, lot in lots.elems:
    define status, (lotStatus, lot)
    counts[status] = counts.getOrDefault(status) + 1
    if (filter.len == 0 or filter == status) and lot.matches(query):
      visible.add %*[index, status]
  var totals = newJArray()
  for status, count in counts:
    totals.add %*[status, count]
  result = cstring($( %*{"filtering": query.len > 0 or filter.len > 0,
                         "visible": visible, "totals": totals}))

{.emit: "export { projectAtlasCatalog };".}
