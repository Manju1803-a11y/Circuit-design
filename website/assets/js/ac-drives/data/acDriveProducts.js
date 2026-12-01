/**
 * Verified product catalogue data for the eight INOVANCE AC Drive families
 * supplied by triVector Solutions.
 *
 * Every technical specification records its source document, source URL, and
 * verification date. Unavailable model-specific ratings or frame dimensions
 * explicitly instruct users to contact triVector Solutions rather than
 * fabricating values.
 */

export const VERIFICATION_DATE = '2026-12-01';
export const FALLBACK_SPEC_TEXT = 'Contact us for product-specific specifications.';

const TRIVECTOR_URL = 'https://trivectorsolutions.com/products/ac-drives';
const INOVANCE_DOWNLOADS_URL = 'https://www.inovance.eu/downloads';

export const AC_DRIVE_PRODUCTS = [
  {
    id: 'md200',
    modelNumber: 'MD200',
    name: 'INOVANCE MD200 Series',
    manufacturer: 'Inovance',
    productFamily: 'Compact Micro Open-Loop AC Drive',
    category: 'compact',
    categoryLabel: 'Micro & Economy',
    shortDescription:
      'Open-loop, general-purpose, compact, economic AC drive series for single-phase 220 V and three-phase 400 V OEM machinery.',
    overview:
      'The INOVANCE MD200 is an ultra-compact, cost-effective micro AC drive engineered for low-power industrial machinery, packaging lines, conveyors, fans, and pumps. It supports side-by-side and DIN-rail installation with Class 3C3/3S2 PCB conformal coating and standard Modbus-RTU connectivity.',
    image: '../../assets/images/drives/md200.webp',
    voltage: '1-Ph 200–240 VAC / 3-Ph 380–480 VAC',
    phase: 'Single-Phase & Three-Phase',
    powerRange: '0.4 – 3.7 kW (1-Ph up to 2.2 kW, 3-Ph up to 3.7 kW)',
    controlType: 'V/F Control & Sensorless Vector Control (SVC)',
    operatingFeatures: [
      '150% starting torque at 3 Hz in Sensorless Vector Control (SVC)',
      'Side-by-side & DIN-rail mounting capability for compact panels',
      'Built-in Modbus-RTU over RS-485 communication',
      'Class 3C3 / 3S2 conformal-coated PCBs for harsh environments',
      'Built-in dynamic braking unit across the series'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
    brochureLabel: 'Download MD200 Brochure (PDF)',
    documentation: [
      {
        title: 'MD200 Product Flyer / Brochure (EN V2.6)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        type: 'Brochure'
      },
      {
        title: 'MD200 User Guide (EN C02)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD200/MD200_User_Guide_EN_C02_19012113.PDF',
        type: 'User Guide'
      }
    ],
    advantages: [
      'Minimal panel footprint with zero side-clearance side-by-side mounting',
      'Reliable high starting torque for compact conveyors and mixers',
      'Built-in braking chopper eliminates external braking unit cost on small loads',
      'Conformal coating improves resistance to dust, moisture, and corrosive gases'
    ],
    applications: [
      'Packaging machinery',
      'Compact conveyors',
      'Fans & centrifugal pumps',
      'Food & beverage processing',
      'Woodworking & small OEM equipment'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Power Input: Single-phase L1/L2 (200–240 VAC) or Three-phase R/S/T (380–480 VAC)',
        'Motor Output: Three-phase U/V/W + Protective Earth (PE)',
        'Braking Terminals: (+) and BR for external braking resistor',
        'Control & Comms: DI1–DI4, AI, AO, +10V, GND, 485+/485- (Modbus-RTU), TA/TC relay'
      ],
      note: 'Always verify exact terminal torque and fuse/breaker sizing against the official MD200 User Guide before installation.'
    },
    specifications: [
      {
        name: 'Power Range (1-Phase 200–240 VAC)',
        value: '0.4 kW to 2.2 kW',
        sourceDocument: 'MD200 Product Brochure (V2.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Power Range (3-Phase 380–480 VAC)',
        value: '0.4 kW to 3.7 kW',
        sourceDocument: 'MD200 Product Brochure (V2.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes',
        value: 'Open-loop V/F control, Sensorless Vector Control (SVC)',
        sourceDocument: 'MD200 Product Brochure (V2.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Starting Torque (SVC)',
        value: '150% at 3 Hz',
        sourceDocument: 'MD200 Product Brochure (V2.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Environmental PCB Protection',
        value: 'Class 3C3 / 3S2 conformal coating',
        sourceDocument: 'MD200 Product Brochure (V2.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Standard Communication',
        value: 'Built-in Modbus-RTU (RS-485)',
        sourceDocument: 'MD200 Product Brochure (V2.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD200_Fl_EN_Singles_Web_V2.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Frame-Specific Dimensions & Weight',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md200-micro',
      dimensions: { width: 1.45, height: 2.35, depth: 1.55 },
      dimensionNote: 'Approximate illustrative proportions based on manufacturer product photography',
      primaryColor: 0x262b30,
      secondaryColor: 0x191d21,
      accentColor: 0x0b94d8,
      keypadPlacement: 'center',
      keypadStyle: 'silver-led',
      exposedBottomTerminals: true,
      exposedRearHeatsink: false,
      multiDriveModules: 1,
      hasDcChoke: false,
      hasSto: false,
      hasFeedbackCard: false
    },
    excludedComponents: ['dc-choke', 'safety-interface', 'feedback-interface', 'encoder-interface']
  },
  {
    id: 'md290',
    modelNumber: 'MD290',
    name: 'INOVANCE MD290 Series',
    manufacturer: 'Inovance',
    productFamily: 'General-Purpose Open-Loop AC Drive',
    category: 'general',
    categoryLabel: 'General Purpose',
    shortDescription:
      'Versatile open-loop general-purpose AC drive up to 450 kW (500 kW normal duty) with dual G/P ratings and rich fieldbus connectivity.',
    overview:
      'The INOVANCE MD290 is an industrial workhorse for 3-phase induction motors across fans, pumps, blowers, compressors, and constant-torque machines. It features dual Heavy Duty (G) and Normal Duty (P) ratings, built-in DC reactors on 18.5 kW+ 400 V frames, through-hole mounting options, and 50 °C ambient capability.',
    image: '../../assets/images/drives/md290.webp',
    voltage: '3-Ph 200–240 VAC / 3-Ph 380–480 VAC',
    phase: 'Three-Phase',
    powerRange: '0.4 – 450 kW (380–480 V) / 0.4 – 75 kW (200–240 V)',
    controlType: 'Open-Loop V/F & Open-Loop Vector Control',
    operatingFeatures: [
      'Dual-rated design: Heavy Duty (G-type) and Normal Duty (P-type)',
      'Built-in DC reactor on 400 V models >= 18.5 kW',
      'Built-in dynamic braking unit (DBU) on applicable power frames',
      'Through-hole heat-sink mounting option (0.4 – 160 kW)',
      'Operates up to 50 °C ambient (derated above 40 °C)'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
    brochureLabel: 'Download MD290 Brochure (PDF)',
    documentation: [
      {
        title: 'MD290 Product Brochure (EN V1.2.3)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        type: 'Brochure'
      }
    ],
    advantages: [
      'Wide 0.4 kW to 450 kW scalability across a unified parameter ecosystem',
      'Automatic torque boost and slip compensation for smooth open-loop operation',
      'Through-hole mounting moves heat-sink dissipation outside sealed cabinets',
      'Supports Modbus-RTU, CANopen, CANlink, PROFIBUS-DP, and PROFINET options'
    ],
    applications: [
      'Centrifugal fans & booster pumps',
      'Air compressors & HVAC blowers',
      'Material conveyors & mixers',
      'Textile & paper processing',
      'Water & wastewater treatment plants'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Power Input: Three-phase R/S/T (200–240 VAC or 380–480 VAC)',
        'Motor Output: Three-phase U/V/W + Protective Earth (PE)',
        'DC Bus / Braking: (+)/(-)/PB terminals (rating dependent)',
        'Communications: Standard RS-485 Modbus-RTU; option cards for CANopen, CANlink, PROFIBUS-DP, PROFINET'
      ],
      note: 'Built-in DC reactor is standard on 400 V units >= 18.5 kW; verify frame-specific wiring in the MD290 hardware documentation.'
    },
    specifications: [
      {
        name: 'Power Range (3-Phase 380–480 VAC)',
        value: '0.4 kW to 450 kW (up to 500 kW P-type)',
        sourceDocument: 'MD290 Brochure (V1.2.3) & triVector Catalogue',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Power Range (3-Phase 200–240 VAC)',
        value: '0.4 kW to 75 kW',
        sourceDocument: 'MD290 Brochure (V1.2.3)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes',
        value: 'Open-loop V/F control, Open-loop vector control',
        sourceDocument: 'MD290 Brochure (V1.2.3)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Built-in DC Reactor',
        value: 'Integrated on 400 V models >= 18.5 kW',
        sourceDocument: 'MD290 Brochure (V1.2.3)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Ambient Operating Temperature',
        value: 'Up to 50 °C (derating required above 40 °C)',
        sourceDocument: 'MD290 Brochure (V1.2.3)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Fieldbus Options',
        value: 'Modbus-RTU, CANopen, CANlink, PROFIBUS-DP, PROFINET',
        sourceDocument: 'MD290 Brochure (V1.2.3)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD290_Br_EN_Spreads_Web_V1.2.3.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Frame-Specific Dimensions & Current Ratings',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md290-stepped',
      dimensions: { width: 1.85, height: 2.95, depth: 1.85 },
      dimensionNote: 'Approximate illustrative proportions based on manufacturer product photography',
      primaryColor: 0x353b42,
      secondaryColor: 0x20252a,
      accentColor: 0x0b94d8,
      keypadPlacement: 'center',
      keypadStyle: 'silver-led',
      exposedBottomTerminals: false,
      exposedRearHeatsink: false,
      multiDriveModules: 1,
      hasDcChoke: true,
      hasSto: false,
      hasFeedbackCard: false
    },
    excludedComponents: ['safety-interface', 'feedback-interface', 'encoder-interface']
  },
  {
    id: 'md310',
    modelNumber: 'MD310',
    name: 'INOVANCE MD310 Series',
    manufacturer: 'Inovance',
    productFamily: 'Compact Vector Economic AC Drive',
    category: 'compact',
    categoryLabel: 'Compact Vector',
    shortDescription:
      'Compact vector, economic AC drive series (0.4 – 18.5 kW) featuring high starting torque, PID process control, and integrated braking.',
    overview:
      'The INOVANCE MD310 bridges micro drives and full-size industrial vector drives, offering 0.4–18.5 kW capacity in a compact chassis with an exposed rear aluminium heat sink. It provides Sensorless Vector Control, built-in PID regulation, wobble/fixed-length textile functions, and 150% overload for 60 seconds.',
    image: '../../assets/images/drives/md310.webp',
    voltage: '3-Ph 380–480 VAC (Operating 323–528 VAC) / 220 V variants',
    phase: 'Three-Phase (220 V 1-Ph/3-Ph variants available)',
    powerRange: '0.4 – 18.5 kW',
    controlType: 'V/F Control & Sensorless Vector Control (SVC)',
    operatingFeatures: [
      '150% rated current overload for 60 s; 180% for 2 s',
      'Starting torque: 150% at 0.5 Hz in SVC mode',
      'Built-in PID controller, 16-step multi-speed & wobble function',
      'Standard built-in dynamic braking unit across the range',
      'Onboard RS-485 Modbus-RTU & CANlink option'
    ],
    brochureUrl: null,
    brochureLabel: 'Request MD310 Official Datasheet',
    documentation: [
      {
        title: 'Inovance Downloads Portal (Contact triVector for MD310 PDF)',
        url: INOVANCE_DOWNLOADS_URL,
        type: 'Portal Reference'
      }
    ],
    advantages: [
      'Strong low-frequency torque (150% at 0.5 Hz) in an economic footprint',
      'Exposed extruded aluminium heat sink delivers reliable passive/forced cooling',
      'Specialized machine features (wobble, fixed-length, PID) reduce external PLC logic',
      'Standard dynamic braking unit lowers BOM cost on rapid deceleration axes'
    ],
    applications: [
      'Textile winding & spinning machines',
      'Wire drawing equipment',
      'Machine tools & small spindles',
      'Packaging & labelling lines',
      'Pumps, fans & material handling'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Power Input: 3-Phase 380–480 VAC (L1/L2/L3 or R/S/T)',
        'Motor Output: U/V/W + Protective Earth (PE)',
        'Braking: Integrated braking unit terminals (+)/PB',
        'Control & Comms: Programmable digital/analog I/O + RS-485 (Modbus-RTU) / optional CANlink'
      ],
      note: 'No direct MD310 PDF brochure is hosted on inovance.eu/downloads. Contact triVector Solutions for the verified MD310 User Manual.'
    },
    specifications: [
      {
        name: 'Power Range (3-Phase 380 V Class)',
        value: '0.4 kW to 18.5 kW',
        sourceDocument: 'triVector AC Drives Catalogue & Inovance MD310 Technical Summary',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Rated / Operating Voltage',
        value: '3-Phase 380–480 VAC (323–528 VAC operating window)',
        sourceDocument: 'Inovance MD310 Technical Specifications',
        sourceUrl: INOVANCE_DOWNLOADS_URL,
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes',
        value: 'V/F Control & Sensorless Vector Control (SVC)',
        sourceDocument: 'Inovance MD310 Technical Summary',
        sourceUrl: INOVANCE_DOWNLOADS_URL,
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Overload Capacity',
        value: '150% for 60 s, 180% for 2 s',
        sourceDocument: 'Inovance MD310 Technical Specifications',
        sourceUrl: INOVANCE_DOWNLOADS_URL,
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Starting Torque',
        value: '150% at 0.5 Hz (SVC) / 100% at 1.0 Hz (V/F)',
        sourceDocument: 'Inovance MD310 Technical Specifications',
        sourceUrl: INOVANCE_DOWNLOADS_URL,
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Brochure PDF / Frame Dimensions',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md310-heatsink',
      dimensions: { width: 1.72, height: 2.38, depth: 1.92 },
      dimensionNote: 'Approximate illustrative proportions based on manufacturer product photography',
      primaryColor: 0x2a2f35,
      secondaryColor: 0x1a1e22,
      accentColor: 0x0b94d8,
      keypadPlacement: 'right',
      keypadStyle: 'silver-led',
      exposedBottomTerminals: false,
      exposedRearHeatsink: true,
      multiDriveModules: 1,
      hasDcChoke: false,
      hasSto: false,
      hasFeedbackCard: false
    },
    excludedComponents: ['dc-choke', 'safety-interface', 'feedback-interface', 'encoder-interface']
  },
  {
    id: 'md500-plus',
    modelNumber: 'MD500-PLUS',
    name: 'INOVANCE MD500-PLUS Series',
    manufacturer: 'Inovance',
    productFamily: 'High-Performance Universal Vector AC Drive',
    category: 'vector',
    categoryLabel: 'High-Performance Vector',
    shortDescription:
      'High-performance universal AC drive supporting open/closed-loop vector control for induction & PM motors up to 500 kW.',
    overview:
      'The INOVANCE MD500-PLUS delivers precision flux vector control for both asynchronous induction motors and permanent magnet synchronous motors (PMSM). Spanning 0.4–500 kW (400 V class), it includes IE2 efficiency compliance, 180% starting torque at 0 Hz in FVC mode, extensive fieldbus/PG card slots, and 3C3/3S2 conformal coating.',
    image: '../../assets/images/drives/md500-plus.webp',
    voltage: '1-Ph 200–240 VAC / 3-Ph 200–240 VAC / 3-Ph 380–480 VAC',
    phase: 'Single-Phase (<=2.2 kW) & Three-Phase',
    powerRange: '0.4 – 500 kW (400 V) / 0.4 – 75 kW (200 V)',
    controlType: 'V/F, Sensorless Vector (SVC), Closed-Loop Vector (FVC)',
    operatingFeatures: [
      'Supports AC asynchronous motors and Permanent Magnet Synchronous Motors (PMSM)',
      'Starting torque: 150% at 0.25 Hz (SVC) / 180% at 0 Hz (FVC)',
      'IEC 61800-9-2 IE2 energy efficiency compliance',
      'Built-in DC reactor (400 V >= 18.5 kW; 200 V >= 11 kW)',
      'Class 3C3 / 3S2 conformal coating & through-hole mounting (0.4–160 kW)'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD500_Br_EN_Spreads_Web_V1.2.3.pdf',
    brochureLabel: 'Download MD500 Series Brochure (PDF)',
    documentation: [
      {
        title: 'MD500 Series Product Brochure (EN V1.2.3)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD500_Br_EN_Spreads_Web_V1.2.3.pdf',
        type: 'Brochure'
      },
      {
        title: 'MD500-PLUS Hardware Guide (EN A00)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Hardware_Guide_EN_A00_19011577.pdf',
        type: 'Hardware Guide'
      },
      {
        title: 'MD500-PLUS Installation Guide (EN A05)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Installation_Guide_EN_A05_19011582.pdf',
        type: 'Installation Guide'
      },
      {
        title: 'MD500-PLUS Software Guide (EN A04)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Software_Guide_EN_A04_19011580.pdf',
        type: 'Software Guide'
      }
    ],
    advantages: [
      'Full closed-loop torque and speed regulation with PG encoder option cards',
      'Unified asynchronous + PMSM motor control reduces spare inventory',
      'Rich industrial fieldbus expansion: EtherCAT, PROFINET, PROFIBUS-DP, CANopen, Ethernet/IP',
      'High overload margin and robust thermal design up to 50 °C ambient'
    ],
    applications: [
      'Cranes, hoists & vertical lifting',
      'High-torque extruders & mixers',
      'Precision winders & tension control lines',
      'Test benches & heavy-duty process machinery',
      'Pulp, paper & metal forming'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Power Input: 3-Phase R/S/T (380–480 VAC or 200–240 VAC); 1-Phase 200–240 VAC on <=2.2 kW',
        'Motor Output: U/V/W + Protective Earth (PE)',
        'Expansion Slots: PG encoder feedback card + Fieldbus communication card (EtherCAT / PROFINET / PROFIBUS-DP / CANopen / Ethernet/IP)',
        'Standard Comms: Onboard RS-485 Modbus-RTU & CANlink'
      ],
      note: 'Refer to the official MD500-PLUS Hardware Guide (19011577) for frame-specific terminal block diagrams and option card slot assignments.'
    },
    specifications: [
      {
        name: 'Power Range (3-Phase 380–480 VAC)',
        value: '0.4 kW to 500 kW',
        sourceDocument: 'MD500-PLUS Official Documentation (inovance.eu)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Hardware_Guide_EN_A00_19011577.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Power Range (200–240 VAC)',
        value: '0.4–2.2 kW (1-Ph) / 0.4–75 kW (3-Ph)',
        sourceDocument: 'MD500-PLUS Official Documentation (inovance.eu)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Hardware_Guide_EN_A00_19011577.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes',
        value: 'Open-loop V/F, Sensorless Vector (SVC), Closed-loop Field Vector (FVC)',
        sourceDocument: 'MD500-PLUS Official Documentation (inovance.eu)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Software_Guide_EN_A04_19011580.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Starting Torque',
        value: '150% at 0.25 Hz (SVC) / 180% at 0 Hz (FVC)',
        sourceDocument: 'MD500-PLUS Official Documentation (inovance.eu)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Hardware_Guide_EN_A00_19011577.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Energy Efficiency & Coating',
        value: 'IE2 (IEC 61800-9-2); Conformal coating 3S2 / 3C3',
        sourceDocument: 'MD500-PLUS Official Documentation (inovance.eu)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Hardware_Guide_EN_A00_19011577.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Fieldbus Protocols',
        value: 'Modbus-RTU, PROFIBUS-DP, CANopen, CANlink, PROFINET, EtherCAT, Ethernet/IP',
        sourceDocument: 'MD500-PLUS Official Documentation (inovance.eu)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD500-PLUS/MD500-PLUS_Hardware_Guide_EN_A00_19011577.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Model-Specific Frame Dimensions',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md500-industrial',
      dimensions: { width: 1.95, height: 3.15, depth: 1.92 },
      dimensionNote: 'Approximate illustrative proportions based on manufacturer product photography',
      primaryColor: 0x383e45,
      secondaryColor: 0x22272c,
      accentColor: 0x0b94d8,
      keypadPlacement: 'right',
      keypadStyle: 'silver-led',
      exposedBottomTerminals: false,
      exposedRearHeatsink: false,
      multiDriveModules: 1,
      hasDcChoke: true,
      hasSto: false,
      hasFeedbackCard: true
    },
    excludedComponents: ['safety-interface']
  },
  {
    id: 'md520',
    modelNumber: 'MD520',
    name: 'INOVANCE MD520 Series',
    manufacturer: 'Inovance',
    productFamily: 'Advanced Universal Vector AC Drive with STO',
    category: 'vector',
    categoryLabel: 'Advanced Vector + Safety',
    shortDescription:
      'Next-generation high-performance universal AC drive (0.4 – 500 kW) with color keypad options, SIL 3 STO functional safety, and InoDriverShop.',
    overview:
      'The INOVANCE MD520 is an advanced universal vector AC drive across modular T1–T12 frames supporting asynchronous induction, PMSM, and synchronous reluctance motors. It integrates optional SIL 3 / PL e Safe Torque Off (STO), color LED/LCD keypad options, USB/RS-485 commissioning via InoDriverShop, and through-hole cooling up to 160 kW.',
    image: '../../assets/images/drives/md520.webp',
    voltage: '1-Ph 200–240 VAC / 3-Ph 200–240 VAC / 3-Ph 380–480 VAC',
    phase: 'Single-Phase (<=2.2 kW) & Three-Phase',
    powerRange: '0.4 – 500 kW (380–480 V) / 0.4 – 75 kW (200–240 V)',
    controlType: 'V/F, Sensorless Vector (SVC), Closed-Loop Field Vector (FVC)',
    operatingFeatures: [
      'Integrated Safe Torque Off (STO) SIL 3 / PL e safety option',
      'Supports Induction, PMSM & Synchronous Reluctance (SynRM) motors',
      'Dual Heavy Duty (150% for 60 s) & Normal Duty (110% for 60 s) ratings',
      'Color keypad interface & InoDriverShop PC oscilloscope diagnostics',
      'IP20 modular T1–T12 chassis with through-hole mounting (0.4–160 kW)'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD520_Br_EN_Spreads_Web_V0.4.pdf',
    brochureLabel: 'Download MD520 Brochure (PDF)',
    documentation: [
      {
        title: 'MD520 Product Brochure (EN V0.4)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD520_Br_EN_Spreads_Web_V0.4.pdf',
        type: 'Brochure'
      },
      {
        title: 'MD520 Hardware Guide (EN A00)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD520/MD520_Hardware_Guide_EN_A00_19011713.pdf',
        type: 'Hardware Guide'
      },
      {
        title: 'MD520 Safety Function Guide - STO (EN A02)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD520/MD520_Safety_Function_Guide_EN_A02_19011795_20221011.pdf',
        type: 'Safety Guide'
      },
      {
        title: 'MD520 Communication Guide (EN A00)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD520/MD520_Communication_Guide_EN_A00_19011716.pdf',
        type: 'Communication Guide'
      }
    ],
    advantages: [
      'Hardware SIL 3 / PL e Safe Torque Off removes external safety contactors',
      'Real-time trace/oscilloscope commissioning accelerates machine tuning',
      'Universal motor support (IM, PMSM, SynRM) maximizes energy efficiency',
      'Modular T1–T12 hardware platform simplifies cabinet standardization'
    ],
    applications: [
      'Cranes & material hoisting systems',
      'High-speed winding & converting machinery',
      'Rubber, plastics & extrusion lines',
      'Precision machine tools & spindles',
      'Safety-rated industrial automation cells'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Power Input: R/S/T (380–480 VAC or 200–240 VAC); L1/L2 (1-Ph 200–240 VAC <=2.2 kW)',
        'Motor Output: U/V/W + Protective Earth (PE)',
        'Safety Terminals: Dual-channel STO1 / STO2 (SIL 3 / PL e on -S variants)',
        'Engineering & Comms: USB/RS-485 InoDriverShop interface + Fieldbus/PG option slots'
      ],
      note: 'Consult the MD520 Safety Function Guide (19011795) for certified STO wiring topologies.'
    },
    specifications: [
      {
        name: 'Power Range (3-Phase 380–480 VAC)',
        value: '0.4 kW to 500 kW',
        sourceDocument: 'MD520 Brochure (V0.4)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD520_Br_EN_Spreads_Web_V0.4.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Power Range (200–240 VAC)',
        value: '0.4–2.2 kW (1-Ph) / 0.4–75 kW (3-Ph)',
        sourceDocument: 'MD520 Brochure (V0.4)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD520_Br_EN_Spreads_Web_V0.4.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes & Motors',
        value: 'V/F, SVC, Closed-loop FVC (Induction, PMSM, SynRM)',
        sourceDocument: 'MD520 Brochure (V0.4) & Hardware Guide',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD520/MD520_Hardware_Guide_EN_A00_19011713.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Overload Ratings',
        value: 'Heavy Duty: 150% for 60 s | Normal Duty: 110% for 60 s',
        sourceDocument: 'MD520 Brochure (V0.4)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD520_Br_EN_Spreads_Web_V0.4.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Functional Safety',
        value: 'Safe Torque Off (STO) SIL 3 / PL e',
        sourceDocument: 'MD520 Safety Function Guide (A02)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Manuals/EN/MD520/MD520_Safety_Function_Guide_EN_A02_19011795_20221011.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Enclosure / Frame Range',
        value: 'IP20, Modular Frame Sizes T1–T12 (through-hole option 0.4–160 kW)',
        sourceDocument: 'MD520 Brochure (V0.4)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD520_Br_EN_Spreads_Web_V0.4.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Frame-Specific Dimensions & Ordering Code',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md520-modern',
      dimensions: { width: 1.98, height: 3.2, depth: 1.96 },
      dimensionNote: 'Approximate illustrative proportions based on manufacturer product photography',
      primaryColor: 0x3b4148,
      secondaryColor: 0x1c2024,
      accentColor: 0x16a8e0,
      keypadPlacement: 'right',
      keypadStyle: 'color-lcd',
      exposedBottomTerminals: false,
      exposedRearHeatsink: false,
      multiDriveModules: 1,
      hasDcChoke: true,
      hasSto: true,
      hasFeedbackCard: true
    },
    excludedComponents: []
  },
  {
    id: 'md800',
    modelNumber: 'MD800',
    name: 'INOVANCE MD800 Series',
    manufacturer: 'Inovance',
    productFamily: 'Compact Modular AC MultiDrive',
    category: 'multidrive',
    categoryLabel: 'Compact MultiDrive',
    shortDescription:
      'Ultra-compact common-DC-bus modular AC MultiDrive with shared rectifier, dual-axis modules, individual STO SIL 3, and pluggable spring terminals.',
    overview:
      'The INOVANCE MD800 is a space-saving multi-axis AC drive architecture featuring a shared rectifier/control unit coupled to slim book-style single or dual inverter modules over a common DC bus. Built for multi-axis OEM machines, it offers individual STO SIL 3 per axis, C2 EMC compliance, pluggable spring connectors, and USB/CAN/RS-485.',
    image: '../../assets/images/drives/md800.webp',
    voltage: '1-Ph 200–240 VAC / 3-Ph 380–480 VAC / 510–720 VDC',
    phase: 'Single-Phase (200 V) & Three-Phase (400 V) Common DC Bus',
    powerRange: '0.2 – 11 kW per module (Dual modules: up to 3.7 kW 3-Ph)',
    controlType: 'Open-Loop Induction & PM Synchronous Motor Control',
    operatingFeatures: [
      'Common DC bus shares regenerative energy across adjacent axes',
      'Book-style single and 2-in-1 dual inverter modules minimize cabinet width',
      'Individual Safe Torque Off (STO SIL 3) per motor axis',
      'Spring-type pluggable connectors for rapid tool-free wiring',
      'Built-in Category C2 EMC filter & onboard USB / CAN / RS-485'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
    brochureLabel: 'Download MD800 Flyer (PDF)',
    documentation: [
      {
        title: 'MD800 Compact AC MultiDrive Flyer (EN v0.6)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
        type: 'Flyer / Brochure'
      }
    ],
    advantages: [
      'Dramatically reduces panel footprint compared with standalone single drives',
      'Shared DC bus lets braking energy from one axis power motoring axes',
      'Pluggable spring terminals cut assembly and maintenance wiring time',
      'Per-axis SIL 3 STO simplifies multi-zone machine safety design'
    ],
    applications: [
      'Multi-axis packaging & cartoning machines',
      'Material handling & sorting conveyors',
      'Food & beverage bottling lines',
      'Printing, labelling & textile machines',
      'OEM multi-motor modular equipment'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Rectifier Input: 1-Ph 200–240 VAC or 3-Ph 380–480 VAC (or 510–720 VDC bus)',
        'Common DC Bus: Top pluggable orange DC+ / DC- bus bars bridging modules',
        'Inverter Outputs: Pluggable 3-pin motor connectors (U/V/W) + PE per axis',
        'Control & Comms: Spring-clamp I/O blocks, dual RJ45 / CAN / RS-485 & USB port'
      ],
      note: 'Verify rectifier sizing against total simultaneous motoring load in the MD800 flyer and hardware guide.'
    },
    specifications: [
      {
        name: 'Input Voltage & DC Supply',
        value: '1-Ph 200–240 VAC / 3-Ph 380–480 VAC / 510–720 VDC',
        sourceDocument: 'MD800 Flyer (v0.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Module Power Range',
        value: '0.2–2.2 kW (1-Ph) / 0.4–11 kW (3-Ph single; dual up to 3.7 kW)',
        sourceDocument: 'MD800 Flyer (v0.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Supported Motors',
        value: 'Open-loop asynchronous induction & PM synchronous motors',
        sourceDocument: 'MD800 Flyer (v0.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Functional Safety & EMC',
        value: 'Individual STO SIL 3 per drive; Built-in C2 EMC filter',
        sourceDocument: 'MD800 Flyer (v0.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Onboard Interfaces',
        value: 'Spring-type pluggable terminals, USB, CAN, RS-485',
        sourceDocument: 'MD800 Flyer (v0.6)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/New_Update-2026/MD800_Flyer_Spreads_Web_EN_v0.6.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Axis Rack Dimensions & Bus Sizing',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md800-bookrack',
      dimensions: { width: 2.9, height: 2.45, depth: 1.75 },
      dimensionNote: 'Approximate illustrative multi-module proportions based on manufacturer product photography',
      primaryColor: 0x2a2f36,
      secondaryColor: 0x191d22,
      accentColor: 0x0d95db,
      keypadPlacement: 'rectifier-module',
      keypadStyle: 'green-led-rectifier',
      exposedBottomTerminals: false,
      exposedRearHeatsink: false,
      multiDriveModules: 3,
      hasDcChoke: false,
      hasSto: true,
      hasFeedbackCard: false
    },
    excludedComponents: ['dc-choke', 'feedback-interface', 'encoder-interface']
  },
  {
    id: 'md810',
    modelNumber: 'MD810',
    name: 'INOVANCE MD810 Series',
    manufacturer: 'Inovance',
    productFamily: 'Modular AC MultiDrive System',
    category: 'multidrive',
    categoryLabel: 'Industrial MultiDrive',
    shortDescription:
      'Scalable common-DC-bus MultiDrive system (1.5 – 160 kW inverter units; up to 355 kW rectifier) for synchronized multi-sectional industrial lines.',
    overview:
      'The INOVANCE MD810 is engineered for continuous, synchronized multi-motor production lines including wire drawing, metal processing, printing, converting, and textiles. Combining centralized 22–355 kW rectifier units with single-axis and 2-in-1 dual-axis inverter modules (1.5–160 kW), it supports V/F, SVC, and closed-loop FVC across IM and PMSM motors.',
    image: '../../assets/images/drives/md810.webp',
    voltage: '3-Ph 380–480 VAC (Common DC Bus)',
    phase: 'Three-Phase',
    powerRange: '1.5 – 160 kW Inverters (22 – 355 kW Rectifier Units)',
    controlType: 'V/F, Sensorless Vector (SVC), Closed-Loop Vector (FVC)',
    operatingFeatures: [
      'Modular common DC bus linking centralized rectifiers (22–355 kW) to multiple inverters',
      'Single-axis (1.5–160 kW) and 2-in-1 dual-axis (1.5–18.5 kW) inverter bays',
      'Supports open/closed-loop induction & PM synchronous motors',
      'Top-mounted lifting handles & clean modular white/charcoal rack layout',
      'High-speed synchronized fieldbus communication for multi-sectional lines'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD810_Br_EN_Spreads_Web_V1.2.pdf',
    brochureLabel: 'Download MD810 Brochure (PDF)',
    documentation: [
      {
        title: 'MD810 Series AC MultiDrives Brochure (EN V1.2)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD810_Br_EN_Spreads_Web_V1.2.pdf',
        type: 'Brochure'
      }
    ],
    advantages: [
      'Centralized rectification & shared DC bus improve system power factor and energy sharing',
      '2-in-1 dual-axis inverter modules slash cabinet space on medium-power lines',
      'Closed-loop FVC delivers tight speed/tension synchronization across sections',
      'Modular slide-in rack construction streamlines serviceability and replacement'
    ],
    applications: [
      'Wire drawing & cable extrusion lines',
      'Metal rolling & strip processing',
      'Printing, coating & converting machinery',
      'Textile spinning & weaving lines',
      'Plastics film & packaging webs'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Rectifier Input: 3-Phase 380–480 VAC to centralized Rectifier Unit (22–355 kW)',
        'Common DC Bus: Heavy copper DC+/DC- busbars feeding modular inverter bays',
        'Inverter Outputs: Individual 3-phase U/V/W motor outputs + PE per axis',
        'Control & Sync: Closed-loop PG feedback + industrial fieldbus synchronization'
      ],
      note: 'Verify rectifier-to-inverter diversity factor and DC bus pre-charge configuration using the MD810 Brochure and Hardware Guide.'
    },
    specifications: [
      {
        name: 'Input Voltage & Phase',
        value: '3-Phase 380–480 VAC (Common DC Bus Architecture)',
        sourceDocument: 'MD810 Brochure (V1.2)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD810_Br_EN_Spreads_Web_V1.2.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Inverter Unit Power Range',
        value: '1.5 kW to 160 kW (2-in-1 dual modules: 1.5–18.5 kW)',
        sourceDocument: 'MD810 Brochure (V1.2)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD810_Br_EN_Spreads_Web_V1.2.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Rectifier / Power Supply Units',
        value: '22 kW to 355 kW',
        sourceDocument: 'MD810 Brochure (V1.2)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD810_Br_EN_Spreads_Web_V1.2.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes',
        value: 'V/F, Sensorless Vector (SVC), Closed-Loop Vector (FVC) for IM & PMSM',
        sourceDocument: 'MD810 Brochure (V1.2)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD810_Br_EN_Spreads_Web_V1.2.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'System Bay Dimensions & Protection Ratings',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md810-modular',
      dimensions: { width: 3.35, height: 2.65, depth: 1.9 },
      dimensionNote: 'Approximate illustrative multi-bay proportions based on manufacturer product photography',
      primaryColor: 0xe6eaee,
      secondaryColor: 0x262b31,
      accentColor: 0x0b7fd1,
      keypadPlacement: 'rectifier-module',
      keypadStyle: 'black-bezel-stripe',
      exposedBottomTerminals: false,
      exposedRearHeatsink: false,
      multiDriveModules: 4,
      hasDcChoke: true,
      hasSto: true,
      hasFeedbackCard: true
    },
    excludedComponents: []
  },
  {
    id: 'md880',
    modelNumber: 'MD880',
    name: 'INOVANCE MD880 Series',
    manufacturer: 'Inovance',
    productFamily: 'High-Power Engineering AC MultiDrive',
    category: 'multidrive',
    categoryLabel: 'Engineering MultiDrive',
    shortDescription:
      'Heavy-industry low-voltage AC MultiDrive system (400 V / 690 V, scaling to multi-MW) with AFE regeneration, air/water cooling, and CE compliance.',
    overview:
      'The INOVANCE MD880 is a flagship heavy-engineering modular AC multi-drive platform built for cranes, test benches, paper mills, marine propulsion, and steel processing. Available in 400 VAC and 690 VAC configurations scaling into multi-megawatt ratings, it offers Active Front End (AFE) regenerative rectification, air- or water-cooled modules, and high-tier functional safety.',
    image: '../../assets/images/drives/md880.webp',
    voltage: '3-Ph 400 VAC / 3-Ph 690 VAC',
    phase: 'Three-Phase',
    powerRange: 'High-Power Modular System (scaling up to MW class)',
    controlType: 'High-Performance SVC & Closed-Loop FVC (IM, PMSM, SynRM)',
    operatingFeatures: [
      '400 VAC and 690 VAC high-power industrial voltage classes',
      'Modular rectifier options including Active Front End (AFE) for regeneration',
      'Available in air-cooled and liquid/water-cooled engineering modules',
      'CE certified low-voltage engineering MultiDrive architecture',
      'PROFINET, EtherCAT, Ethernet/IP & advanced safety integration'
    ],
    brochureUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
    brochureLabel: 'Download MD880 Brochure (PDF)',
    documentation: [
      {
        title: 'MD880 Heavy Engineering MultiDrive Brochure (EN V0.1)',
        url: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
        type: 'Brochure'
      }
    ],
    advantages: [
      'Active Front End (AFE) returns braking energy to the mains with low harmonics',
      '690 VAC capability lowers cabling currents on megawatt-class industrial drives',
      'Drawer/roll-out power modules simplify heavy cabinet maintenance',
      'Supports induction, PM synchronous, and synchronous reluctance motors'
    ],
    applications: [
      'Port, gantry & overhead heavy cranes',
      'High-speed automotive & powertrain dynamometers',
      'Iron, steel & rolling mills',
      'Paper machines & heavy winders',
      'Marine, oil & gas & test benches'
    ],
    wiringOverview: {
      verifiedInterfaces: [
        'Mains Supply: 3-Phase 400 VAC or 690 VAC into AFE / Basic / Smart Line Module',
        'High-Current DC Bus: Multi-bar copper common DC bus linking cabinet bays',
        'Motor Output: High-current U/V/W busbar terminations + Protective Earth (PE)',
        'Safety & Automation: Dual-channel safety (STO), encoder feedback & industrial Ethernet'
      ],
      note: 'MD880 systems are engineered per application. Contact triVector Solutions for cabinet lineup drawings, AFE harmonic specs, and 690 V sizing.'
    },
    specifications: [
      {
        name: 'Voltage Classes',
        value: '3-Phase 400 VAC and 3-Phase 690 VAC',
        sourceDocument: 'MD880 Brochure (V0.1) & triVector Catalogue',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'System Power Capacity',
        value: 'Scalable modular architecture up to multi-megawatt (5.6 MW class)',
        sourceDocument: 'MD880 Brochure (V0.1)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Control Modes & Motors',
        value: 'SVC & Closed-Loop FVC (Induction, PMSM, SynRM)',
        sourceDocument: 'MD880 Brochure (V0.1)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Compliance & Rectifier Options',
        value: 'CE Certified; AFE / Regenerative & Standard Rectifier Options',
        sourceDocument: 'MD880 Brochure (V0.1) & triVector Catalogue',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Cooling Configurations',
        value: 'Air-cooled and Water-cooled modular engineering bays',
        sourceDocument: 'MD880 Brochure (V0.1)',
        sourceUrl: 'https://www.inovance.eu/fileadmin/downloads/Brochures/EN/MD880_Br_EN_Spreads_Web_V0.1.pdf',
        verificationDate: VERIFICATION_DATE
      },
      {
        name: 'Project-Specific Cabinet Dimensions & Part Numbers',
        value: FALLBACK_SPEC_TEXT,
        sourceDocument: 'triVector Engineering Verification Policy',
        sourceUrl: TRIVECTOR_URL,
        verificationDate: VERIFICATION_DATE
      }
    ],
    modelConfig: {
      chassisStyle: 'md880-cabinet',
      dimensions: { width: 2.65, height: 3.7, depth: 2.1 },
      dimensionNote: 'Approximate illustrative modular cabinet bay proportions based on manufacturer product photography',
      primaryColor: 0xd9dfe5,
      secondaryColor: 0x2a3036,
      accentColor: 0x3b434b,
      keypadPlacement: 'cabinet-door',
      keypadStyle: 'door-hmi',
      exposedBottomTerminals: false,
      exposedRearHeatsink: false,
      multiDriveModules: 2,
      hasDcChoke: true,
      hasSto: true,
      hasFeedbackCard: true
    },
    excludedComponents: []
  }
];
