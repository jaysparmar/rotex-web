-- Add the CSR card to the "Stay Informed" header menu on existing databases.
-- Does nothing if that menu is absent or already links to /csr.
UPDATE "GlobalConfig"
SET "data" = json_insert(
  "data",
  '$.header.nav[' || (
    SELECT nav."key" FROM json_each("GlobalConfig"."data", '$.header.nav') AS nav
    WHERE json_extract(nav."value", '$.label') = 'Stay Informed'
  ) || '].megaMenu.columns[#]',
  json('{"groups":[{"heading":"CSR","href":"/csr","description":"Our commitment to communities and sustainability"}]}')
)
WHERE EXISTS (
  SELECT 1 FROM json_each("GlobalConfig"."data", '$.header.nav') AS nav
  WHERE json_extract(nav."value", '$.label') = 'Stay Informed'
    AND json_extract(nav."value", '$.megaMenu.type') = 'flat'
    AND instr(nav."value", '"/csr"') = 0
);
