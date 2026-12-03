<?php

// Pintu masuk Laravel di Vercel. Hanya /tmp yang bisa ditulis, jadi cache dan view hasil kompilasi diarahkan ke sana.
foreach (['/tmp/views', '/tmp/cache'] as $folder) {
    if (! is_dir($folder)) {
        mkdir($folder, 0777, true);
    }
}

require __DIR__.'/../public/index.php';
