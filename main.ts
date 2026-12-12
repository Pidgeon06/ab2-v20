let AnalogP0Switch = 0
let yaw = 0
let roll = 0
let pitch = 0
let radioReceivedTime = 0
let startTime = 0
let cpuTime = 0
let motorTesting = false
let throttle = 0
let mode = 0
let arm = 0
let mcExists = false
let gyroType = 0
let oldP0 = 0
let expoFactor = 90
let expoSetting = 2
let motorD = 0
let motorB = 0
let motorC = 0
let motorA = 0
let rollPitchI = 0
let rollPitchP = 0
let rollPitchD = 12
let yawP = 5
let yawD = 70
let batterymVoltSmooth = 3700
let imuRoll = 0
let imuPitch = 0
let stable = true
let batteryVolt = 0
let imuYaw = 0
let radioGroup = 7

function batteryIcon(level: number) {
    led.plot(2, 4)
    led.plot(2, 0)
    for (let index = 0; index <= 3; index++) {
        led.plot(1, index + 1)
        led.plot(3, index + 1)
    }
    if (level > 0) {
        for (let index2 = 0; index2 <= level; index2++) {
            led.plot(2, 5 - index2)
        }
    } else {
        led.plot(0, 0)
        led.plot(2, 2)
        led.plot(4, 4)
    }
}

function expo(inp: number) {
    if (inp >= 0) {
        return inp / expoSetting + inp * inp / expoFactor
    } else {
        return inp / expoSetting - inp * inp / expoFactor
    }
}

function dots() {
    basic.clearScreen()
    led.plot(Math.map(roll, -15, 15, 0, 4), Math.map(pitch, -15, 15, 4, 0))
    led.plot(Math.map(yaw, -30, 30, 0, 4), 4)
    if (arm == 1 || throttle > 0) {
        led.plot(0, 0)
    }
    if (mcExists) {
        led.plot(2, 0)
    }
    if (radioReceivedTime > 0 && input.runningTime() - radioReceivedTime < 400) {
        led.plot(4, 0)
    }
    airbit.smartBar(0, throttle)
    airbit.smartBar(4, airbit.batteryLevel())
}

function motorLed() {
    basic.clearScreen()
    led.plotBrightness(0, 4, motorA)
    led.plotBrightness(0, 0, motorB)
    led.plotBrightness(4, 4, motorC)
    led.plotBrightness(4, 0, motorD)
    led.plot(Math.map(imuRoll, -15, 15, 0, 4), Math.map(imuPitch, -15, 15, 4, 0))
}

function motorTest() {
    motorA = 0
    motorB = 0
    motorC = 0
    motorD = 0
    motorTesting = true
    motorB = 80
    for (let index = 0; index < 50; index++) {
        basic.clearScreen()
        airbit.rotateDot(1, 1, 1, 10)
        basic.pause(20)
    }
    motorB = 0
    motorD = 80
    for (let index = 0; index < 50; index++) {
        basic.clearScreen()
        airbit.rotateDot(3, 1, 1, -10)
        basic.pause(20)
    }
    motorD = 0
    motorC = 80
    for (let index = 0; index < 50; index++) {
        basic.clearScreen()
        airbit.rotateDot(3, 3, 1, 10)
        basic.pause(20)
    }
    motorC = 0
    motorA = 80
    for (let index = 0; index < 50; index++) {
        basic.clearScreen()
        airbit.rotateDot(1, 3, 1, -10)
        basic.pause(20)
    }
    motorA = 0
    motorTesting = false
    mode = 0
}

function screen() {
    if (mode == 0) {
        dots()
    } else if (mode == 1) {
        led.plotBarGraph(airbit.batteryLevel(), 100)
    } else if (mode == 2) {
        basic.showNumber(throttle)
    } else if (mode == 3) {
        motorTest()
    } else if (mode == 4) {
        basic.clearScreen()
        motorLed()
    } else if (mode == 5) {
        basic.showNumber(airbit.batterymVolt())
    }
}

function simpleBatteryCheck() {
    basic.clearScreen()
    if (airbit.batterymVolt() > 4050) {
        batteryIcon(4)
    } else if (airbit.batterymVolt() > 3900) {
        batteryIcon(3)
    } else if (airbit.batterymVolt() > 3750) {
        batteryIcon(2)
    } else if (airbit.batterymVolt() > 3600) {
        batteryIcon(1)
    } else {
        batteryIcon(0)
    }
}

function mainLoop() {
    while (true) {
        if (gyroType > 0) {
            airbit.IMU_sensorRead()
            airbit.calculateAngles()
            airbit.stabilisePid()
        }
        basic.pause(5)

        if (arm == 1 || throttle > 0) {
            let basePwm = Math.constrain(Math.round(throttle * 2.55), 0, 255)
            if (throttle == 0) {
                basePwm = 35
            }
            airbit.MotorSpeed(basePwm, basePwm, basePwm, basePwm)
        } else {
            airbit.cleanReg()
            if (motorTesting) {
                airbit.MotorSpeed(motorA, motorB, motorC, motorD)
            } else {
                airbit.MotorSpeed(0, 0, 0, 0)
            }
        }
        cpuTime = input.runningTime() - startTime
        startTime = input.runningTime()
    }
}

input.onButtonPressed(Button.A, function () {
    arm = 0
    throttle = 0
    mode = 0
    airbit.MotorSpeed(0, 0, 0, 0)
})

input.onButtonPressed(Button.B, function () {
    arm = 0
    throttle = 0
    mode = 3
})

bluetooth.startUartService()
bluetooth.onUartDataReceived(serial.delimiters(Delimiters.NewLine), function () {
    let raw = bluetooth.uartReadUntil(serial.delimiters(Delimiters.NewLine)).trim()
    if (raw.length >= 2 && raw.indexOf("=") == -1) {
        raw = raw.substr(0, 1) + "=" + raw.substr(1)
    }
    let parts = raw.split("=")
    if (parts.length == 2) {
        let name = parts[0].trim()
        let value = parseFloat(parts[1].trim())
        if (value >= -1000 && value <= 1000) {
            radioReceivedTime = input.runningTime()
            if (name == "A" || name == "a") {
                arm = value == 1 ? 1 : 0
                if (arm == 0) {
                    throttle = 0
                    roll = 0
                    pitch = 0
                }
            } else if (name == "T" || name == "t") {
                throttle = Math.constrain(value, 0, 100)
                arm = throttle > 0 ? 1 : 0
                let pwm = Math.constrain(Math.round(throttle * 2.55), 0, 255)
                if (throttle == 0) {
                    arm = 0
                    roll = 0
                    pitch = 0
                    airbit.MotorSpeed(0, 0, 0, 0)
                } else {
                    airbit.MotorSpeed(pwm, pwm, pwm, pwm)
                }
            } else if (name == "P" || name == "p") {
                pitch = Math.constrain(expo(value) / -3, -15, 15)
            } else if (name == "R" || name == "r") {
                roll = Math.constrain(expo(value) / 3, -15, 15)
            } else if (name == "Y" || name == "y") {
                yaw += value * 0.1
            }
        }
    }
})

basic.showNumber(radioGroup)
simpleBatteryCheck()
basic.pause(1000)
rollPitchP = 0.7
rollPitchI = 0.004
rollPitchD = 12
yawP = 5
yawD = 70
expoSetting = 2
expoFactor = 45 * 45 / (45 - 45 / expoSetting)
i2crr.setI2CPins(DigitalPin.P2, DigitalPin.P1)
oldP0 = 1000
basic.pause(100)
airbit.DetectGyro()
basic.clearScreen()
if (gyroType == 0) {
    basic.showString("NG")
} else {
    basic.showNumber(gyroType)
}
airbit.IMU_Start()
basic.pause(100)
airbit.PCA_Start()
while (mcExists == false) {
    airbit.PCA_Start()
    basic.showString("Connect battery", 100)
}
basic.showString("M")
airbit.IMU_gyro_calibrate()
airbit.cleanReg()

basic.forever(function () {
    mainLoop()
})
basic.forever(function () {
    airbit.batteryCalculation()
})
basic.forever(function () {
    screen()
})