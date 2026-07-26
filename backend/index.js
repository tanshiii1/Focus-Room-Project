const express = require('express');
const app = express();

app.get('/',(req, res) => {
    res.send('server is alive!');
});

app.listen(4000,() =>{
    console.log('Server running on http://localhost:4000');

});