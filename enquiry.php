<?php
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Vary: Origin');
function respond($status, $state) {
    http_response_code($status);
    echo json_encode(['state' => $state]);
    exit;
}
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (!in_array($origin, ['https://aiwithsahil.org','https://www.aiwithsahil.org','https://web-growth-portfolio.frozencicada3.chatgpt.site','https://sahilalam0913.github.io'], true)) respond(403,'origin');
header('Access-Control-Allow-Origin: '.$origin);
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(204);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(405,'method');
if (strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') respond(415,'type');
$raw = file_get_contents('php://input',false,null,0,8193);
if (!$raw || strlen($raw)>8192) respond(400,'invalid');
$data=json_decode($raw,true,5);
if (!is_array($data) || !empty($data['_honey'])) respond(422,'invalid');
foreach (['name'=>60,'email'=>160,'services'=>260,'timeline'=>40,'message'=>600] as $key=>$max) {
    if (!isset($data[$key]) || !is_string($data[$key])) respond(422,'invalid');
    $value=trim($data[$key]);
    if ($value==='' || preg_match('/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/',$value) || preg_match_all('/./us',$value)>$max) respond(422,'invalid');
    $data[$key]=$value;
}
$email=$data['email'];
if (!filter_var($email,FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n<>]/',$email.$data['name'])) respond(422,'invalid');
$services=['Website','Shopify','Google Ads','SEO & GEO','Local search','Social media','Personal branding','Online presence','Something else'];
if (array_diff(explode(', ',$data['services']),$services) || !in_array($data['timeline'],['Flexible','Within a month','1–3 months','3+ months'],true)) respond(422,'invalid');
$dir=sys_get_temp_dir().'/sahil-brief-'.substr(hash('sha256',__DIR__),0,18);
if (!is_dir($dir) && !mkdir($dir,0700) && !is_dir($dir)) respond(503,'busy');
$file=fopen($dir.'/limits','c+');
if (!$file || !flock($file,LOCK_EX)) respond(503,'busy');
$now=time();
$entries=json_decode(stream_get_contents($file),true) ?: [];
$entries=array_values(array_filter($entries,function($item) use ($now){return $item[0]>$now-900;}));
$ip=hash('sha256',$_SERVER['REMOTE_ADDR'] ?? '');
$id=hash('sha256',json_encode($data));
foreach ($entries as $item) if ($item[2]===$id && $item[3] && $item[0]>$now-120) respond(200,'queued');
if (count($entries)>=45 || count(array_keys(array_column($entries,1),$ip,true))>=5) respond(429,'limit');
$body="New portfolio enquiry from aiwithsahil.org\n\n";
foreach (['name','email','services','timeline','message'] as $field) $body.=ucfirst($field).": ".$data[$field]."\n\n";
$headers="From: Sahil Portfolio <portfolio@aiwithsahil.org>\r\nReply-To: ".$email."\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64";
$sent=function_exists('mail') && mail('sahilwork122@gmail.com','New portfolio project brief',chunk_split(base64_encode($body)),$headers);
$entries[]=[$now,$ip,$id,$sent];
rewind($file);
ftruncate($file,0);
fwrite($file,json_encode($entries));
fclose($file);
respond($sent?200:503,$sent?'queued':'unavailable');
