import data from './bintoconvert.json' with { type: 'json' };

export function converter() {
    const num = Math.floor(Math.random() * 5) + 2;
    console.log(num)
    const hexValue = BigInt('0b' + data[num]).toString(16).toUpperCase();
    fetch(`http://192.168.1.88/ctrl.cgi?secret=abcd&cmd=set_outputs&id=0&value=${hexValue.padStart(32, '0')}`);
}
