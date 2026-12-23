export const objectives: Record<string, string[]> = {
  "1.1": [
    "Explain how on-demand resources shorten the time to launch a product.",
    "Choose between scaling up and scaling out as demand grows.",
    "Separate elasticity, agility, global reach and high availability in a business scenario.",
  ],
  "1.2": [
    "Name the six Well-Architected pillars and give an example of each.",
    "Match a design change to its primary goal, such as faster recovery or a lower bill.",
    "Identify when to automate operations, remove a single point of failure or measure environmental impact.",
  ],
  "1.3": [
    "Identify the six AWS Cloud Adoption Framework perspectives and who uses them.",
    "Choose among the seven migration strategies by how much the workload must change.",
    "Distinguish tracking a migration from moving files, replicating a database or converting a schema.",
  ],
  "1.4": [
    "Compare fixed costs, variable costs and the total cost of running a data center.",
    "Choose between bringing an eligible license and paying for a license with the service.",
    "Explain how rightsizing, automation and purchasing at scale each reduce costs.",
  ],
  "2.1": [
    "Assign physical security, guest OS maintenance, access policies and data protection to the correct owner.",
    "Explain how the boundary shifts across EC2, RDS, S3 and Lambda.",
    "Give an example of a control that AWS and customers implement at different layers.",
  ],
  "2.2": [
    "Match audit evidence, API history, resource changes and application logs to the right AWS tools.",
    "Identify how Region selection, service eligibility and industry rules affect compliance.",
    "Choose controls for stored data, network traffic and multiple AWS accounts.",
  ],
  "2.3": [
    "Choose between IAM users, groups, roles and federated access for a given identity.",
    "Explain least privilege, explicit denies and the limits of an organization policy.",
    "Describe how to protect root access, issue temporary credentials and store application secrets.",
  ],
  "2.4": [
    "Tell a threat finding from a vulnerability report or a sensitive data discovery.",
    "Compare WAF, Shield and Firewall Manager by what each protects.",
    "Locate AWS security guidance and find third-party tools through AWS Marketplace.",
  ],
  "3.1": [
    "Choose a console, command line or SDK based on how an operation will run.",
    "Explain how templates let teams repeat and review infrastructure changes.",
    "Classify cloud, hybrid and on-premises deployment examples.",
  ],
  "3.2": [
    "Describe how data centers, Availability Zones, Regions and edge locations fit together.",
    "Choose a location based on residency, latency, product availability and cost.",
    "Distinguish a zone failure from regional disaster recovery.",
  ],
  "3.3": [
    "Choose VMs, containers or functions based on runtime and server management needs.",
    "Map memory, compute, storage and accelerated workloads to instance families.",
    "Distinguish container registries, orchestration, serverless compute, scaling and load balancing.",
  ],
  "3.4": [
    "Choose relational, key-value, graph, cache or warehouse storage from the data access pattern.",
    "Compare read replicas and Multi-AZ failover for an RDS database.",
    "Decide when migration requires data replication, schema conversion or both.",
  ],
  "3.5": [
    "Explain how a VPC, subnet, route table and gateway affect connectivity.",
    "Compare stateful security groups with stateless network ACLs.",
    "Choose private connectivity, VPN, DNS or edge caching from the network requirement.",
  ],
  "3.6": [
    "Choose between object, block, shared file and temporary local storage.",
    "Use access frequency, retrieval time and resilience to choose an S3 storage class.",
    "Separate lifecycle rules, versioning, hybrid file access and backup policies.",
  ],
  "3.7": [
    "Identify the right AI service from the input and expected output.",
    "Distinguish ready-made AI APIs, foundation models and custom model training.",
    "Match streams, data preparation, queries, large-scale processing and dashboards to services.",
  ],
  "3.8": [
    "Choose between a queue, pub/sub topic, event bus and workflow.",
    "Recognize tools for building, releasing and tracing an application.",
    "Match email, contact centers, desktops, application streaming, frontend hosting and connected devices to services.",
  ],
  "4.1": [
    "Compare commitment, interruption risk, tenancy and capacity guarantees for EC2 purchases.",
    "Explain when a reservation discount can apply across zones, sizes or linked accounts.",
    "Account for data transfer, retrieval charges and storage duration.",
  ],
  "4.2": [
    "Choose a tool to estimate, analyze, export or alert on costs.",
    "Explain how consolidated billing and discount sharing work across accounts.",
    "Distinguish resource tags from activated cost allocation tags.",
  ],
  "4.3": [
    "Choose the support channel for billing questions, technical cases, urgent issues and suspected abuse.",
    "Differentiate AWS Health, Trusted Advisor, documentation and community guidance.",
    "Decide when to use a partner, a Marketplace product or AWS consulting services.",
  ],
};
export const tips: Record<string, string> = {
  "1.1":
    "Adding capacity is scalability. Adding and releasing it as demand changes is elasticity. Shipping a new idea quickly is agility.",
  "1.2":
    "Trace the goal to a pillar. Recovery points to reliability, efficient resource selection to performance efficiency, and less environmental impact to sustainability.",
  "1.3":
    "Identify how much the application changes. Moving unchanged is rehosting, adopting managed components is replatforming, and redesigning the application is refactoring.",
  "1.4":
    "Compare total costs over the same period. Include facilities and idle capacity on premises, then usage, licenses, support and transfer in the cloud.",
  "2.1":
    "Draw the management boundary. AWS patches an RDS host. You patch a guest OS on EC2 and manage access to your data in both cases.",
  "2.2":
    "An audit of API activity points to CloudTrail. A history of resource settings points to Config. A request for an AWS compliance report points to Artifact.",
  "2.3":
    "Start with who needs access. A workload can assume a role. A workforce can use IAM Identity Center. A customer can sign in through Cognito.",
  "2.4":
    "Separate sensitive data discovery (Macie), vulnerability scanning (Inspector) and threat detection (GuardDuty).",
  "3.1":
    "Identify the interface. The console is interactive, the CLI runs commands, an SDK integrates code, and a CloudFormation template describes resources.",
  "3.2":
    "Separate availability from geography. Multiple zones in one Region protect against a zone failure. A regional outage calls for a second Region.",
  "3.3":
    "Look for control requirements. EC2 offers OS control. Fargate runs containers without host administration. Lambda runs event-driven functions.",
  "3.4":
    "Look at the access pattern. Choose a relational engine for joins, DynamoDB for key-based access and Redshift for large analytical queries.",
  "3.5":
    "A security group follows the network interface and remembers connections. A network ACL evaluates traffic crossing a subnet boundary in both directions.",
  "3.6":
    "Identify the interface before the price. An object API suggests S3, a virtual disk suggests EBS and shared Linux file access suggests EFS.",
  "3.7":
    "Name the input and output. Transcribe turns speech into text. Polly does the reverse. Textract extracts text and structure from documents.",
  "3.8":
    "Work waiting for a consumer suggests SQS. Broadcasting one message to many subscribers suggests SNS. Coordinating steps suggests Step Functions.",
  "4.1":
    "Check whether the workload can stop, whether the usage is predictable and whether capacity must be guaranteed. Each changes the purchasing decision.",
  "4.2":
    "Separate forecasts for proposed resources (Pricing Calculator), analysis of actual spend (Cost Explorer) and threshold alerts (Budgets).",
  "4.3":
    "Check who is affected. Public service status is different from account-specific AWS Health events. Follow the current AWS plan comparison for support entitlements.",
};
