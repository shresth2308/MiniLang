// Simulates a rule-based sensor monitoring system
// (the kind of thing MiniLang is designed for)

let sensor_value = 72;
let threshold_warn  = 60;
let threshold_crit  = 80;

if (sensor_value >= threshold_crit) {
    alert "CRITICAL: sensor value exceeded critical threshold!";
} else {
    if (sensor_value >= threshold_warn) {
        alert "WARNING: sensor value is above warning threshold.";
    } else {
        print "OK: sensor value is within safe range.";
    }
}

print "Sensor value was:";
print sensor_value;
