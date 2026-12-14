#include <Wire.h>

// Bench only: no radio, OTP writes or calibration. TX goes to MAX3485 DI.
int readReg(uint8_t addr, uint8_t reg) {
  Wire.beginTransmission(addr);
  Wire.write(reg);
  if (Wire.endTransmission(false) || Wire.requestFrom(addr, (uint8_t)1) != 1) return -1;
  return Wire.read();
}

void writeReg(uint8_t addr, uint8_t reg, uint8_t value) {
  Wire.beginTransmission(addr);
  Wire.write(reg);
  Wire.write(value);
  Wire.endTransmission();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(6, 7, 100000);
  Serial1.begin(9600, SERIAL_8N1, 20, 10);
}

void loop() {
  const uint8_t addresses[] = {0x36, 0x06, 0x68, 0x69, 0x76, 0x77};
  Serial.print("I2C:");
  for (uint8_t addr : addresses) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() != 0) continue;
    Serial.printf(" 0x%02X", addr);
    if (addr == 0x36 || addr == 0x06) {
      int reg = addr == 0x36 ? 0x0C : 0x03;
      int hi = readReg(addr, reg), lo = readReg(addr, reg + 1);
      if (hi >= 0 && lo >= 0) {
        int angle = addr == 0x36 ? ((hi & 15) << 8) | lo : (hi << 6) | (lo >> 2);
        Serial.printf("(angle_raw=%d)", angle);
      }
    } else if (addr == 0x68 || addr == 0x69) {
      int id = readReg(addr, 0x0F);
      Serial.printf("(ID=%02X)", id);
      if (id == 0xD3) {
        writeReg(addr, 0x20, 0x0F); // Normal mode, XYZ enabled
        Serial.printf("(Z_high=%d)", readReg(addr, 0x2D));
      }
    } else {
      int id = readReg(addr, 0xD0);
      Serial.printf("(ID=%02X)", id);
      if (id == 0x60) {
        writeReg(addr, 0xF2, 1);
        writeReg(addr, 0xF4, 0x25); // Single forced T/P/H measurement
      }
    }
  }
  Serial.println();
  Serial1.println("OPEN800 TEST");
  delay(500);
}
