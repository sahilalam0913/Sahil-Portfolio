<?php
declare(strict_types=1);
ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Link: </mcp-card.json>; rel="describedby"; type="application/mcp-server-card+json"');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !in_array($origin, ['https://aiwithsahil.org', 'https://www.aiwithsahil.org'], true)) {
    http_response_code(403); exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST'); http_response_code(405); exit;
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    http_response_code(415); exit;
}
$version = $_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? '';
$versions = ['2025-11-25', '2025-06-18'];
if ($version !== '' && !in_array($version, $versions, true)) {
    http_response_code(400); exit;
}
$raw = file_get_contents('php://input', false, null, 0, 65537);
if ($raw === false || strlen($raw) > 65536) { http_response_code(413); exit; }
header('Content-Type: application/json; charset=utf-8');
function rpc($id, $result = null, $code = null, $message = '') {
    echo json_encode($code === null
        ? ['jsonrpc'=>'2.0','id'=>$id,'result'=>$result]
        : ['jsonrpc'=>'2.0','id'=>$id,'error'=>['code'=>$code,'message'=>$message]],
        JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
$q = json_decode($raw, false, 32);
if (json_last_error() !== JSON_ERROR_NONE) rpc(null, null, -32700, 'Parse error');
if (!is_object($q) || ($q->jsonrpc ?? null) !== '2.0' || !is_string($q->method ?? null)) {
    rpc(null, null, -32600, 'Invalid Request');
}
if (!property_exists($q, 'id')) { http_response_code(202); exit; }
$id = $q->id;
if (!is_string($id) && !is_int($id)) rpc(null, null, -32600, 'Invalid Request');
$p = $q->params ?? (object)[];
if (!is_object($p)) rpc($id, null, -32602, 'Invalid params');
$info = ['name'=>'org.aiwithsahil/portfolio','version'=>'1.0.0'];
$caps = ['resources'=>(object)[],'tools'=>(object)[]];
$uri = 'https://aiwithsahil.org/llms.txt';
$cardUri = 'mcp://server-card.json';
$resource = ['uri'=>$uri,'name'=>'AI With Sahil public portfolio','description'=>'Public services and site links','mimeType'=>'text/plain'];
$card = ['uri'=>$cardUri,'name'=>'Legacy MCP discovery card','mimeType'=>'application/json'];
$tool = ['name'=>'get_public_portfolio','description'=>'Read the current public portfolio summary and service links.',
    'inputSchema'=>['type'=>'object','properties'=>(object)[],'additionalProperties'=>false],
    'annotations'=>['readOnlyHint'=>true,'destructiveHint'=>false,'idempotentHint'=>true,'openWorldHint'=>false]];
switch ($q->method) {
    case 'initialize':
        $requested = $p->protocolVersion ?? '';
        rpc($id, ['protocolVersion'=>in_array($requested,$versions,true)?$requested:$versions[0],
            'serverInfo'=>$info,'capabilities'=>$caps,'instructions'=>'Read-only public portfolio data; no enquiries or account access.']);
    case 'ping': rpc($id, (object)[]);
    case 'resources/list': rpc($id, ['resources'=>[$resource,$card]]);
    case 'resources/templates/list': rpc($id, ['resourceTemplates'=>[]]);
    case 'tools/list': rpc($id, ['tools'=>[$tool]]);
    case 'resources/read':
        if (!in_array($p->uri ?? '', [$uri,$cardUri], true)) rpc($id,null,-32602,'Unknown resource');
        break;
    case 'tools/call':
        if (($p->name ?? '') !== $tool['name'] || (isset($p->arguments) &&
            (!is_object($p->arguments) || count(get_object_vars($p->arguments))))) rpc($id,null,-32602,'Unknown tool or arguments');
        break;
    default: rpc($id,null,-32601,'Method not found');
}
$isCard = $q->method === 'resources/read' && $p->uri === $cardUri;
$file = $isCard ? __DIR__.'/.well-known/mcp/server-card.json' : __DIR__.'/llms.txt';
$txt = is_file($file) ? file_get_contents($file,false,null,0,131072) : false;
if ($txt === false) rpc($id,null,-32603,'Portfolio unavailable');
if ($q->method === 'resources/read') rpc($id,['contents'=>[['uri'=>$isCard?$cardUri:$uri,'mimeType'=>$isCard?'application/json':'text/plain','text'=>$txt]]]);
rpc($id,['content'=>[['type'=>'text','text'=>$txt]],'isError'=>false]);
