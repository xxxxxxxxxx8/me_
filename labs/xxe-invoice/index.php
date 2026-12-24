<?php
// Reads an XML invoice. /v1 uses a flag that sounds safe and is not, /v2 leaves it out.
$flags = ['/v1/invoice' => LIBXML_NOENT, '/v2/invoice' => LIBXML_NONET][$_SERVER['REQUEST_URI']] ?? null;
header('Content-Type: application/json');
if ($flags === null) { http_response_code(404); exit('{"error":"not found"}'); }

$doc = new DOMDocument();
if (!@$doc->loadXML(file_get_contents('php://input'), $flags)) { http_response_code(422); exit('{"error":"this is not XML"}'); }
$read = fn($tag) => $doc->getElementsByTagName($tag)->item(0)?->textContent;
echo json_encode(['saved' => true, 'number' => $read('number'), 'customer' => $read('customer')], JSON_UNESCAPED_SLASHES);
